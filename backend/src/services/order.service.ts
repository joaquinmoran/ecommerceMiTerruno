import { OrderRepository } from '../repositories/order.repository';
import { CartRepository } from '../repositories/cart.repository';
import { ProductRepository } from '../repositories/product.repository';
import { AddressRepository } from '../repositories/address.repository';
import { DiscountService } from './discount.service';
import { CreateOrderDto, UpdateOrderStatusDto, OrderFiltersDto } from '../dto/order.dto';
import { OrderWithItems } from '../models/order.model';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { withTransaction } from '../config/database';
import { buildMeta } from '../utils/pagination';

/**
 * Servicio de pedidos.
 * La creación de un pedido es la operación más crítica del sistema:
 * involucra múltiples tablas y debe ejecutarse dentro de una transacción para garantizar
 * consistencia (si algo falla, todo se revierte).
 */
export class OrderService {
  constructor(
    private orderRepo = new OrderRepository(),
    private cartRepo = new CartRepository(),
    private productRepo = new ProductRepository(),
    private addressRepo = new AddressRepository(),
    private discountService = new DiscountService()
  ) {}

  // Listado de pedidos para administradores (puede filtrar por usuario y estado)
  async getAllOrders(filters: OrderFiltersDto) {
    const { orders, total } = await this.orderRepo.findAll(filters);
    return { orders, meta: buildMeta(filters.page, filters.limit, total) };
  }

  // Listado de pedidos propios del usuario autenticado (fuerza userId en los filtros)
  async getMyOrders(userId: string, filters: OrderFiltersDto) {
    const enriched = { ...filters, userId };
    return this.getAllOrders(enriched);
  }

  // Devuelve el detalle de un pedido. Los clientes solo pueden ver sus propios pedidos.
  async getOrderById(id: string, userId: string, isAdmin: boolean): Promise<OrderWithItems> {
    const order = await this.orderRepo.findByIdWithItems(id);
    if (!order) throw new NotFoundError('Order');
    if (!isAdmin && order.userId !== userId) throw new ForbiddenError('Access denied');
    return order;
  }

  /**
   * Crea un pedido a partir del carrito activo del usuario.
   *
   * Flujo dentro de la transacción:
   * 1. Valida las direcciones (deben pertenecer al usuario)
   * 2. Verifica que el carrito no esté vacío y que haya stock para todos los ítems
   * 3. Calcula el descuento si se proporcionó un cupón
   * 4. Crea el registro del pedido
   * 5. Crea las líneas de detalle (order_items) con el precio actual del producto
   * 6. Decrementa el stock de cada producto (-quantity)
   * 7. Incrementa el contador de usos del cupón
   * 8. Vacía el carrito
   *
   * Si cualquier paso falla, la transacción hace ROLLBACK y el stock queda intacto.
   */
  async createOrder(userId: string, dto: CreateOrderDto): Promise<OrderWithItems> {
    const shippingAddr = await this.addressRepo.findByIdAndUserId(dto.shippingAddressId, userId);
    if (!shippingAddr) throw new NotFoundError('Shipping address');

    const billingAddr = await this.addressRepo.findByIdAndUserId(dto.billingAddressId, userId);
    if (!billingAddr) throw new NotFoundError('Billing address');

    const cart = await this.cartRepo.findWithItemsByUserId(userId);
    if (!cart || cart.items.length === 0) throw new BadRequestError('Cart is empty');

    // Validación previa de stock para todos los ítems antes de abrir la transacción
    for (const item of cart.items) {
      if (item.productStock < item.quantity) {
        throw new BadRequestError(`Insufficient stock for "${item.productName}"`);
      }
    }

    const subtotal = cart.total;
    let discountAmount = 0;
    let discountId: string | null = null;

    if (dto.discountCode) {
      const result = await this.discountService.validate({
        code: dto.discountCode,
        orderAmount: subtotal,
      });
      discountAmount = result.discountAmount;
      discountId = result.discount.id;
    }

    const shippingCost = dto.shippingCost ?? 0;
    // El total nunca puede ser negativo aunque el descuento supere el subtotal
    const total = Math.max(0, subtotal - discountAmount + shippingCost);

    const order = await withTransaction(async (client) => {
      const newOrder = await this.orderRepo.create(
        {
          userId,
          subtotal,
          discountAmount,
          shippingCost,
          total,
          discountId,
          shippingAddressId: dto.shippingAddressId,
          billingAddressId: dto.billingAddressId,
          notes: dto.notes,
        },
        client
      );

      // Se snapshottean los precios actuales en order_items (no se referencian los del producto)
      const orderItems = cart.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.productPrice,
      }));

      await this.orderRepo.createItems(newOrder.id, orderItems, client);

      // Descuenta el stock con delta negativo; la BD impide que baje de 0
      for (const item of cart.items) {
        const ok = await this.productRepo.updateStock(item.productId, -item.quantity, client);
        if (!ok) throw new BadRequestError(`Stock could not be reserved for "${item.productName}"`);
      }

      if (discountId) {
        const discountRepo = (this.discountService as any).discountRepo;
        await discountRepo.incrementUsesCount(discountId, client);
      }

      // El carrito se vacía una vez que el pedido fue creado exitosamente
      await this.cartRepo.clearCart(cart.id, client);

      return newOrder;
    });

    return (await this.orderRepo.findByIdWithItems(order.id))!;
  }

  /**
   * Cambia el estado de un pedido (solo administradores).
   * Las transiciones válidas están definidas en validateStatusTransition.
   */
  async updateOrderStatus(id: string, dto: UpdateOrderStatusDto): Promise<OrderWithItems> {
    const order = await this.orderRepo.findById(id);
    if (!order) throw new NotFoundError('Order');
    this.validateStatusTransition(order.status, dto.status);

    await this.orderRepo.updateStatus(id, dto.status);
    return (await this.orderRepo.findByIdWithItems(id))!;
  }

  /**
   * Cancela un pedido y devuelve el stock a los productos.
   * Solo se puede cancelar si el pedido está en estado 'pending' o 'confirmed'.
   * La devolución de stock también ocurre dentro de una transacción.
   */
  async cancelOrder(id: string, userId: string, isAdmin: boolean): Promise<OrderWithItems> {
    const order = await this.orderRepo.findById(id);
    if (!order) throw new NotFoundError('Order');
    if (!isAdmin && order.userId !== userId) throw new ForbiddenError('Access denied');

    const cancellable = ['pending', 'confirmed'];
    if (!cancellable.includes(order.status)) {
      throw new BadRequestError(`Cannot cancel an order with status "${order.status}"`);
    }

    await withTransaction(async (client) => {
      await this.orderRepo.updateStatus(id, 'cancelled', client);

      // Devuelve el stock incrementando con delta positivo
      const items = await this.orderRepo.findByIdWithItems(id);
      if (items) {
        for (const item of items.items) {
          await this.productRepo.updateStock(item.productId, item.quantity, client);
        }
      }
    });

    return (await this.orderRepo.findByIdWithItems(id))!;
  }

  /**
   * Valida que la transición de estado sea permitida según el flujo definido.
   * Previene cambios de estado inconsistentes (ej: pasar de 'delivered' a 'pending').
   */
  private validateStatusTransition(current: string, next: string): void {
    const transitions: Record<string, string[]> = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['processing', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered'],
      delivered: ['refunded'],
      cancelled: [],
      refunded: [],
    };
    if (!transitions[current]?.includes(next)) {
      throw new BadRequestError(`Cannot transition from "${current}" to "${next}"`);
    }
  }
}
