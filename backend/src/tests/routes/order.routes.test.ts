/**
 * Tests de integración: rutas de pedidos.
 *
 * Casos clave:
 *  - Admin ve todos los pedidos; cliente solo los propios (mismo endpoint, lógica distinta)
 *  - GET /:id verifica propiedad: un cliente no puede ver pedidos de otro usuario (403)
 *  - PATCH /:id/status es exclusivo de admin (cambio de estado del flujo de entrega)
 *  - POST /:id/cancel lo pueden hacer tanto el cliente (su pedido) como el admin (cualquiera)
 *  - Crear un pedido con carrito vacío retorna 400
 */

import {
  NotFoundError, ForbiddenError, BadRequestError,
} from '../../utils/errors';
import { mockOrderWithItems, mockPaginationMeta } from '../helpers/mock-data';
import { adminToken, customerToken } from '../helpers/auth.helper';

const mockGetAllOrders    = jest.fn();
const mockGetMyOrders     = jest.fn();
const mockGetOrderById    = jest.fn();
const mockCreateOrder     = jest.fn();
const mockUpdateStatus    = jest.fn();
const mockCancelOrder     = jest.fn();

jest.mock('../../services/order.service', () => ({
  OrderService: jest.fn().mockImplementation(() => ({
    getAllOrders:       mockGetAllOrders,
    getMyOrders:       mockGetMyOrders,
    getOrderById:      mockGetOrderById,
    createOrder:       mockCreateOrder,
    updateOrderStatus: mockUpdateStatus,
    cancelOrder:       mockCancelOrder,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/orders';
const ORDER_ID = 'order-uuid-1111-1111-1111-111111111111';

// UUIDs válidos requeridos por CreateOrderDto (z.string().uuid())
const validCreateBody = {
  shippingAddressId: '44444444-4444-4444-4444-444444444444',
  billingAddressId:  '44444444-4444-4444-4444-444444444444',
};

describe('Order Routes', () => {

  // ── GET /orders ─────────────────────────────────────────────────────────────

  describe('GET /orders', () => {
    it('200: admin recibe todos los pedidos con paginación', async () => {
      mockGetAllOrders.mockResolvedValue({ orders: [mockOrderWithItems], meta: mockPaginationMeta });

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('meta');
      expect(mockGetAllOrders).toHaveBeenCalledTimes(1);
      // El admin usa getAllOrders, no getMyOrders
      expect(mockGetMyOrders).not.toHaveBeenCalled();
    });

    it('200: cliente recibe solo sus propios pedidos', async () => {
      mockGetMyOrders.mockResolvedValue({ orders: [mockOrderWithItems], meta: mockPaginationMeta });

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(mockGetMyOrders).toHaveBeenCalledTimes(1);
      expect(mockGetAllOrders).not.toHaveBeenCalled();
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).get(BASE);

      expect(res.status).toBe(401);
    });
  });

  // ── GET /orders/:id ─────────────────────────────────────────────────────────

  describe('GET /orders/:id', () => {
    it('200: devuelve el detalle completo con ítems y dirección de envío', async () => {
      mockGetOrderById.mockResolvedValue(mockOrderWithItems);

      const res = await request(app)
        .get(`${BASE}/${ORDER_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('items');
      expect(res.body.data).toHaveProperty('shippingAddress');
    });

    it('403: un cliente no puede ver pedidos de otro usuario', async () => {
      mockGetOrderById.mockRejectedValue(new ForbiddenError('Order does not belong to you'));

      const res = await request(app)
        .get(`${BASE}/${ORDER_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si el pedido no existe', async () => {
      mockGetOrderById.mockRejectedValue(new NotFoundError('Order'));

      const res = await request(app)
        .get(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).get(`${BASE}/${ORDER_ID}`);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /orders ────────────────────────────────────────────────────────────

  describe('POST /orders', () => {
    it('201: crea un pedido a partir del carrito del usuario', async () => {
      mockCreateOrder.mockResolvedValue(mockOrderWithItems);

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validCreateBody);

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('id');
      expect(res.body.data).toHaveProperty('status');
    });

    it('400: falla si el carrito del usuario está vacío', async () => {
      mockCreateOrder.mockRejectedValue(new BadRequestError('Cart is empty'));

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validCreateBody);

      expect(res.status).toBe(400);
    });

    it('422: falla si faltan las direcciones de envío y facturación', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});

      expect(res.status).toBe(422);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).post(BASE).send(validCreateBody);

      expect(res.status).toBe(401);
    });
  });

  // ── PATCH /orders/:id/status (admin) ────────────────────────────────────────

  describe('PATCH /orders/:id/status', () => {
    it('200: admin avanza el estado de un pedido en el flujo de entrega', async () => {
      mockUpdateStatus.mockResolvedValue({ ...mockOrderWithItems, status: 'confirmed' });

      const res = await request(app)
        .patch(`${BASE}/${ORDER_ID}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'confirmed' });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('confirmed');
    });

    it('400: falla si la transición de estado no es válida', async () => {
      mockUpdateStatus.mockRejectedValue(
        new BadRequestError('Cannot transition from delivered to pending')
      );

      const res = await request(app)
        .patch(`${BASE}/${ORDER_ID}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'pending' });

      expect(res.status).toBe(400);
    });

    it('403: un cliente no puede cambiar el estado de pedidos', async () => {
      const res = await request(app)
        .patch(`${BASE}/${ORDER_ID}/status`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ status: 'confirmed' });

      expect(res.status).toBe(403);
    });

    it('422: falla si el status enviado no es un valor válido', async () => {
      const res = await request(app)
        .patch(`${BASE}/${ORDER_ID}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'estado-inventado' });

      expect(res.status).toBe(422);
    });
  });

  // ── POST /orders/:id/cancel ─────────────────────────────────────────────────

  describe('POST /orders/:id/cancel', () => {
    it('200: cliente cancela su propio pedido y el stock se revierte', async () => {
      mockCancelOrder.mockResolvedValue({ ...mockOrderWithItems, status: 'cancelled' });

      const res = await request(app)
        .post(`${BASE}/${ORDER_ID}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('cancelled');
    });

    it('200: admin puede cancelar cualquier pedido', async () => {
      mockCancelOrder.mockResolvedValue({ ...mockOrderWithItems, status: 'cancelled' });

      const res = await request(app)
        .post(`${BASE}/${ORDER_ID}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });

    it('400: falla si el pedido ya fue entregado (no cancelable)', async () => {
      mockCancelOrder.mockRejectedValue(
        new BadRequestError('Cannot cancel an order in delivered status')
      );

      const res = await request(app)
        .post(`${BASE}/${ORDER_ID}/cancel`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(400);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).post(`${BASE}/${ORDER_ID}/cancel`);

      expect(res.status).toBe(401);
    });
  });
});
