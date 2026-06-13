/**
 * Tests de integración: rutas de pagos.
 *
 * Casos clave:
 *  - POST /webhook es público (sin autenticación) — lo llama el gateway de pagos
 *  - POST / y GET /:id requieren autenticación
 *  - Un cliente no puede ver el pago de otro usuario (403 de negocio)
 *  - Intentar pagar un pedido que ya tiene pago exitoso retorna 400
 */

import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';
import { mockPayment } from '../helpers/mock-data';
import { adminToken, customerToken } from '../helpers/auth.helper';

const mockCreatePayment  = jest.fn();
const mockGetPaymentById = jest.fn();
const mockHandleWebhook  = jest.fn();

jest.mock('../../services/payment.service', () => ({
  PaymentService: jest.fn().mockImplementation(() => ({
    createPayment:  mockCreatePayment,
    getPaymentById: mockGetPaymentById,
    handleWebhook:  mockHandleWebhook,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/payments';
const PAYMENT_ID = 'pay-uuid-1111-1111-1111-111111111111';

describe('Payment Routes', () => {

  // ── POST /payments/webhook ───────────────────────────────────────────────────

  describe('POST /payments/webhook', () => {
    it('200: endpoint público — acepta notificaciones del gateway sin autenticación', async () => {
      mockHandleWebhook.mockResolvedValue(undefined);

      const res = await request(app)
        .post(`${BASE}/webhook`)
        .send({ event: 'payment.approved', paymentId: PAYMENT_ID });

      expect(res.status).toBe(200);
      expect(res.body.data.received).toBe(true);
    });

    it('500: si el webhook falla internamente, retorna error controlado', async () => {
      mockHandleWebhook.mockRejectedValue(new Error('Webhook processing failed'));

      const res = await request(app)
        .post(`${BASE}/webhook`)
        .send({ event: 'payment.unknown' });

      expect(res.status).toBe(500);
    });
  });

  // ── POST /payments ───────────────────────────────────────────────────────────

  describe('POST /payments', () => {
    const validBody = {
      orderId: '11111111-1111-1111-1111-111111111111', // UUID válido requerido por z.string().uuid()
      method: 'credit_card',
      cardToken: 'tok_test_abc123',
    };

    it('201: procesa el pago de un pedido y retorna el registro de pago', async () => {
      mockCreatePayment.mockResolvedValue(mockPayment);

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('status');
      expect(res.body.data).toHaveProperty('gatewayRef');
    });

    it('404: falla si el pedido no existe', async () => {
      mockCreatePayment.mockRejectedValue(new NotFoundError('Order'));

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(404);
    });

    it('400: falla si el pedido ya tiene un pago exitoso', async () => {
      mockCreatePayment.mockRejectedValue(
        new BadRequestError('Order already has a completed payment')
      );

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(400);
    });

    it('403: falla si el pedido no pertenece al usuario autenticado', async () => {
      mockCreatePayment.mockRejectedValue(
        new ForbiddenError('Order does not belong to you')
      );

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin autenticación', async () => {
      const res = await request(app).post(BASE).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── GET /payments/:id ────────────────────────────────────────────────────────

  describe('GET /payments/:id', () => {
    it('200: el dueño del pago puede ver su detalle', async () => {
      mockGetPaymentById.mockResolvedValue(mockPayment);

      const res = await request(app)
        .get(`${BASE}/${PAYMENT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('method');
      expect(res.body.data).toHaveProperty('amount');
    });

    it('200: admin puede ver cualquier pago', async () => {
      mockGetPaymentById.mockResolvedValue(mockPayment);

      const res = await request(app)
        .get(`${BASE}/${PAYMENT_ID}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });

    it('403: un cliente no puede ver pagos de otro usuario', async () => {
      mockGetPaymentById.mockRejectedValue(
        new ForbiddenError('Payment does not belong to you')
      );

      const res = await request(app)
        .get(`${BASE}/${PAYMENT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si el pago no existe', async () => {
      mockGetPaymentById.mockRejectedValue(new NotFoundError('Payment'));

      const res = await request(app)
        .get(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).get(`${BASE}/${PAYMENT_ID}`);

      expect(res.status).toBe(401);
    });
  });
});
