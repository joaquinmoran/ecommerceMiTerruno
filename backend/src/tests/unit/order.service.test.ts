/**
 * Tests unitarios: OrderService.
 *
 * OrderService es el servicio más complejo de la API:
 *  - createOrder ejecuta múltiples operaciones en una transacción atómica
 *  - cancelOrder revierte el stock de todos los ítems
 *  - updateOrderStatus valida las transiciones del flujo de entrega
 *
 * Por eso merece tests unitarios propios, además de los de integración de rutas.
 *
 * Qué se mockea:
 *  - Todos los repositorios (Address, Cart, Product, Order, Discount)
 *  - withTransaction → ejecuta el callback directamente para simplificar los tests
 *
 * Flujo de cancelOrder (importante para el mock setup):
 *  1. findById         — verifica que el pedido existe y los permisos
 *  2. withTransaction:
 *     a. updateStatus  — cambia a 'cancelled'
 *     b. findByIdWithItems — obtiene los ítems para revertir stock
 *     c. updateStock ×N — +quantity por cada ítem
 *  3. findByIdWithItems — valor de retorno final
 */

import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';
import { mockOrder, mockOrderWithItems, mockCart, mockProduct, mockDiscount, mockAddress } from '../helpers/mock-data';
import { CUSTOMER_ID, ADMIN_ID } from '../helpers/auth.helper';

// ── Mock de withTransaction ──────────────────────────────────────────────────
// Ejecuta el callback directamente con un cliente falso, como si estuviera
// dentro de un BEGIN/COMMIT real.

const mockWithTransaction = jest.fn();

jest.mock('../../config/database', () => ({
  pool: { query: jest.fn() },
  withTransaction: mockWithTransaction,
  testConnection: jest.fn(),
}));

// ── Mock de AddressRepository ────────────────────────────────────────────────
// createOrder valida que shipping y billing address pertenezcan al usuario
// antes de abrir la transacción.

const mockFindByIdAndUserId = jest.fn();

jest.mock('../../repositories/address.repository', () => ({
  AddressRepository: jest.fn().mockImplementation(() => ({
    findByIdAndUserId: mockFindByIdAndUserId,
  })),
}));

// ── Mocks de repositorios ────────────────────────────────────────────────────

const mockFindWithItems      = jest.fn();
const mockFindOrCreateCart   = jest.fn();
const mockClearCart          = jest.fn();

jest.mock('../../repositories/cart.repository', () => ({
  CartRepository: jest.fn().mockImplementation(() => ({
    findWithItemsByUserId: mockFindWithItems,
    findOrCreateByUserId:  mockFindOrCreateCart,
    clearCart:             mockClearCart,
  })),
}));

const mockFindProductById    = jest.fn();
const mockUpdateStock        = jest.fn();

jest.mock('../../repositories/product.repository', () => ({
  ProductRepository: jest.fn().mockImplementation(() => ({
    findById:    mockFindProductById,
    updateStock: mockUpdateStock,
  })),
}));

const mockFindOrderById      = jest.fn();
const mockFindOrderWithItems = jest.fn();
const mockCreateOrder        = jest.fn();
const mockCreateOrderItems   = jest.fn();
const mockUpdateOrderStatus  = jest.fn();
const mockFindAllOrders      = jest.fn();
const mockFindByUserId       = jest.fn();

jest.mock('../../repositories/order.repository', () => ({
  OrderRepository: jest.fn().mockImplementation(() => ({
    findById:          mockFindOrderById,
    findByIdWithItems: mockFindOrderWithItems,
    create:            mockCreateOrder,
    createItems:       mockCreateOrderItems,
    updateStatus:      mockUpdateOrderStatus,
    findAll:           mockFindAllOrders,
    findByUserId:      mockFindByUserId,
  })),
}));

const mockFindDiscountByCode    = jest.fn();
const mockIncrementDiscountUses = jest.fn();

jest.mock('../../repositories/discount.repository', () => ({
  DiscountRepository: jest.fn().mockImplementation(() => ({
    findByCode:         mockFindDiscountByCode,
    incrementUsesCount: mockIncrementDiscountUses,
  })),
}));

// ── Importaciones reales ─────────────────────────────────────────────────────

import { OrderService } from '../../services/order.service';

const fakeClient = {};

// cartWithItems tiene stock suficiente para no fallar en la validación previa
const productItem = {
  ...mockCart.items[0],
  productPrice: mockProduct.price,
  productStock: mockProduct.stock,
};
const cartWithItems = { ...mockCart, items: [productItem] };

describe('OrderService', () => {
  let service: OrderService;

  beforeEach(() => {
    service = new OrderService();
    // withTransaction ejecuta el callback directamente (sin transacción real)
    mockWithTransaction.mockImplementation(async (fn: (client: unknown) => Promise<unknown>) =>
      fn(fakeClient)
    );
  });

  // ── createOrder ──────────────────────────────────────────────────────────────

  describe('createOrder', () => {
    // Ambas direcciones son el mismo UUID para simplificar; el servicio valida
    // shipping y billing por separado (dos llamadas a findByIdAndUserId).
    const dto = {
      shippingAddressId: '44444444-4444-4444-4444-444444444444',
      billingAddressId:  '44444444-4444-4444-4444-444444444444',
      shippingCost: 0,
    };

    it('crea el pedido, los ítems y vacía el carrito en una transacción atómica', async () => {
      mockFindByIdAndUserId.mockResolvedValue(mockAddress);   // shipping + billing
      mockFindWithItems.mockResolvedValue(cartWithItems);
      mockCreateOrder.mockResolvedValue(mockOrder);
      mockCreateOrderItems.mockResolvedValue([]);
      // updateStock recibe un delta negativo (decremento); retornar truthy es suficiente
      mockUpdateStock.mockResolvedValue(mockProduct);
      mockClearCart.mockResolvedValue(undefined);
      mockFindOrderWithItems.mockResolvedValue(mockOrderWithItems);

      const result = await service.createOrder(CUSTOMER_ID, dto);

      expect(result).toHaveProperty('id');
      // El carrito debe vaciarse al finalizar el pedido
      expect(mockClearCart).toHaveBeenCalledTimes(1);
      // Los ítems del pedido deben crearse
      expect(mockCreateOrderItems).toHaveBeenCalledTimes(1);
      // La operación completa debe ejecutarse en una transacción
      expect(mockWithTransaction).toHaveBeenCalledTimes(1);
    });

    it('lanza NotFoundError si la dirección de envío no existe o no pertenece al usuario', async () => {
      // Primera llamada (shipping) retorna null → dirección no encontrada
      mockFindByIdAndUserId.mockResolvedValue(null);

      await expect(service.createOrder(CUSTOMER_ID, dto)).rejects.toBeInstanceOf(NotFoundError);
      // No debe intentar buscar el carrito si las direcciones no son válidas
      expect(mockFindWithItems).not.toHaveBeenCalled();
    });

    it('lanza BadRequestError si el carrito está vacío', async () => {
      mockFindByIdAndUserId.mockResolvedValue(mockAddress);
      mockFindWithItems.mockResolvedValue({ ...cartWithItems, items: [] });

      await expect(service.createOrder(CUSTOMER_ID, dto)).rejects.toBeInstanceOf(BadRequestError);
      // No debe intentar crear el pedido si no hay ítems
      expect(mockCreateOrder).not.toHaveBeenCalled();
    });
  });

  // ── getOrderById ──────────────────────────────────────────────────────────────

  describe('getOrderById', () => {
    it('admin puede ver cualquier pedido independientemente del usuario', async () => {
      mockFindOrderWithItems.mockResolvedValue(mockOrderWithItems);

      const result = await service.getOrderById(mockOrder.id, ADMIN_ID, true);

      expect(result).toHaveProperty('items');
    });

    it('cliente solo puede ver sus propios pedidos', async () => {
      mockFindOrderWithItems.mockResolvedValue(mockOrderWithItems); // userId = CUSTOMER_ID

      // CUSTOMER_ID es el dueño → debe funcionar
      await expect(service.getOrderById(mockOrder.id, CUSTOMER_ID, false)).resolves.toBeDefined();
    });

    it('lanza ForbiddenError si un cliente intenta ver el pedido de otro', async () => {
      mockFindOrderWithItems.mockResolvedValue(mockOrderWithItems); // userId = CUSTOMER_ID

      // ADMIN_ID como cliente (isAdmin=false) → no es el dueño → forbidden
      await expect(
        service.getOrderById(mockOrder.id, ADMIN_ID, false)
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('lanza NotFoundError si el pedido no existe', async () => {
      mockFindOrderWithItems.mockResolvedValue(null);

      await expect(
        service.getOrderById('id-inexistente', ADMIN_ID, true)
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  // ── cancelOrder ──────────────────────────────────────────────────────────────
  //
  // Flujo real del servicio:
  //   findById → (permiso/estado) → withTransaction(updateStatus + findByIdWithItems + updateStock×N)
  //   → findByIdWithItems (retorno)
  //
  // Por eso mockFindOrderById se usa para el check inicial y
  // mockFindOrderWithItems se llama dos veces: dentro y después de la transacción.

  describe('cancelOrder', () => {
    it('cliente cancela su propio pedido y se revierte el stock', async () => {
      // findById para el check de permisos y estado
      mockFindOrderById.mockResolvedValue({ ...mockOrder, status: 'pending' });
      mockUpdateOrderStatus.mockResolvedValue(undefined);
      // Primera llamada: dentro de la transacción para obtener ítems y revertir stock
      // Segunda llamada: después de la transacción para el valor de retorno
      mockFindOrderWithItems
        .mockResolvedValueOnce(mockOrderWithItems)
        .mockResolvedValueOnce({ ...mockOrderWithItems, status: 'cancelled' });
      // updateStock con delta positivo (devolución de stock)
      mockUpdateStock.mockResolvedValue(mockProduct);

      const result = await service.cancelOrder(mockOrder.id, CUSTOMER_ID, false);

      expect(result.status).toBe('cancelled');
      // El stock debe revertirse por cada ítem del pedido
      expect(mockUpdateStock).toHaveBeenCalled();
    });

    it('lanza ForbiddenError si un cliente intenta cancelar el pedido de otro', async () => {
      // El pedido pertenece a CUSTOMER_ID; ADMIN_ID lo intenta cancelar como cliente (isAdmin=false)
      mockFindOrderById.mockResolvedValue({ ...mockOrder, userId: CUSTOMER_ID });

      await expect(
        service.cancelOrder(mockOrder.id, ADMIN_ID, false)
      ).rejects.toBeInstanceOf(ForbiddenError);
    });

    it('lanza BadRequestError si el pedido ya fue entregado (estado no cancelable)', async () => {
      mockFindOrderById.mockResolvedValue({ ...mockOrder, status: 'delivered' });

      await expect(
        service.cancelOrder(mockOrder.id, CUSTOMER_ID, false)
      ).rejects.toBeInstanceOf(BadRequestError);
    });
  });

  // ── updateOrderStatus ─────────────────────────────────────────────────────────
  //
  // Flujo real del servicio:
  //   findById → validateStatusTransition → updateStatus → findByIdWithItems (retorno)

  describe('updateOrderStatus', () => {
    it('avanza el estado del pedido en una transición válida', async () => {
      mockFindOrderById.mockResolvedValue({ ...mockOrder, status: 'pending' });
      mockUpdateOrderStatus.mockResolvedValue(undefined);
      mockFindOrderWithItems.mockResolvedValue({ ...mockOrderWithItems, status: 'confirmed' });

      const result = await service.updateOrderStatus(mockOrder.id, { status: 'confirmed' });

      expect(result.status).toBe('confirmed');
    });

    it('lanza BadRequestError en una transición de estado inválida', async () => {
      // No se puede pasar de delivered a pending
      mockFindOrderById.mockResolvedValue({ ...mockOrder, status: 'delivered' });

      await expect(
        service.updateOrderStatus(mockOrder.id, { status: 'pending' })
      ).rejects.toBeInstanceOf(BadRequestError);
    });

    it('lanza NotFoundError si el pedido no existe', async () => {
      mockFindOrderById.mockResolvedValue(null);

      await expect(
        service.updateOrderStatus('id-inexistente', { status: 'confirmed' })
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
