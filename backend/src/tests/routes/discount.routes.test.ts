/**
 * Tests de integración: rutas de descuentos.
 *
 * Casos clave:
 *  - POST /validate requiere autenticación pero NO admin (cualquier cliente puede validar)
 *  - El resto de las rutas (CRUD) requieren authenticate + requireAdmin
 *  - Código vencido o inactivo retorna 400 (BadRequestError del servicio)
 *  - Código inexistente retorna 404 en validate (NotFoundError) o 400 según implementación
 */

import { NotFoundError, ConflictError, BadRequestError } from '../../utils/errors';
import { mockDiscount, mockPaginationMeta } from '../helpers/mock-data';
import { adminToken, customerToken } from '../helpers/auth.helper';

const mockGetAll  = jest.fn();
const mockGetById = jest.fn();
const mockCreate  = jest.fn();
const mockUpdate  = jest.fn();
const mockDelete  = jest.fn();
const mockValidate = jest.fn();

jest.mock('../../services/discount.service', () => ({
  DiscountService: jest.fn().mockImplementation(() => ({
    getAll:    mockGetAll,
    getById:   mockGetById,
    create:    mockCreate,
    update:    mockUpdate,
    delete:    mockDelete,
    validate:  mockValidate,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/discounts';
const DISCOUNT_ID = 'disc-uuid-1111-1111-1111-111111111111';

describe('Discount Routes', () => {

  // ── POST /discounts/validate ─────────────────────────────────────────────────

  describe('POST /discounts/validate', () => {
    const validBody = { code: 'TEST10', orderAmount: 3000 };

    it('200: cliente valida un código y obtiene el monto de descuento calculado', async () => {
      mockValidate.mockResolvedValue({
        discount: mockDiscount,
        discountAmount: 300,
        finalAmount: 2700,
      });

      const res = await request(app)
        .post(`${BASE}/validate`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('discountAmount');
      expect(res.body.data).toHaveProperty('finalAmount');
    });

    it('400: falla si el código no existe o está inactivo', async () => {
      mockValidate.mockRejectedValue(new BadRequestError('Discount code is not active'));

      const res = await request(app)
        .post(`${BASE}/validate`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(400);
    });

    it('400: falla si el monto no alcanza el mínimo requerido por el descuento', async () => {
      mockValidate.mockRejectedValue(
        new BadRequestError('Order amount does not meet minimum required')
      );

      const res = await request(app)
        .post(`${BASE}/validate`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: 'TEST10', orderAmount: 10 });

      expect(res.status).toBe(400);
    });

    it('401: rechaza sin autenticación (validate también requiere login)', async () => {
      const res = await request(app).post(`${BASE}/validate`).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── GET /discounts (admin) ───────────────────────────────────────────────────

  describe('GET /discounts', () => {
    it('200: admin recibe el listado paginado de descuentos', async () => {
      mockGetAll.mockResolvedValue({ discounts: [mockDiscount], meta: mockPaginationMeta });

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('403: un cliente no puede ver los descuentos del sistema', async () => {
      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).get(BASE);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /discounts (admin) ──────────────────────────────────────────────────

  describe('POST /discounts', () => {
    // CreateDiscountDto requiere validFrom y validUntil (z.string().datetime())
    const validBody = {
      code: 'VERANO25',
      type: 'percentage',
      value: 25,
      description: '25% de descuento de verano',
      validFrom: '2025-01-01T00:00:00Z',
      validUntil: '2025-12-31T23:59:59Z',
    };

    it('201: admin crea un nuevo código de descuento', async () => {
      mockCreate.mockResolvedValue({ ...mockDiscount, code: 'VERANO25' });

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data.code).toBe('VERANO25');
    });

    it('409: falla si el código ya existe', async () => {
      mockCreate.mockRejectedValue(new ConflictError('Discount code already exists'));

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(409);
    });

    it('403: un cliente no puede crear descuentos', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(403);
    });
  });

  // ── GET /discounts/:id (admin) ───────────────────────────────────────────────

  describe('GET /discounts/:id', () => {
    it('200: admin obtiene el detalle de un descuento', async () => {
      mockGetById.mockResolvedValue(mockDiscount);

      const res = await request(app)
        .get(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.code).toBe('TEST10');
    });

    it('404: devuelve 404 si el descuento no existe', async () => {
      mockGetById.mockRejectedValue(new NotFoundError('Discount'));

      const res = await request(app)
        .get(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    it('403: un cliente no puede ver el detalle de descuentos', async () => {
      const res = await request(app)
        .get(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });
  });

  // ── PUT /discounts/:id (admin) ───────────────────────────────────────────────

  describe('PUT /discounts/:id', () => {
    it('200: admin actualiza un descuento existente', async () => {
      mockUpdate.mockResolvedValue({ ...mockDiscount, value: 20 });

      const res = await request(app)
        .put(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ value: 20 });

      expect(res.status).toBe(200);
    });

    it('403: un cliente no puede modificar descuentos', async () => {
      const res = await request(app)
        .put(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ value: 99 });

      expect(res.status).toBe(403);
    });
  });

  // ── DELETE /discounts/:id (admin) ────────────────────────────────────────────

  describe('DELETE /discounts/:id', () => {
    it('204: admin elimina un descuento', async () => {
      mockDelete.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it('403: un cliente no puede eliminar descuentos', async () => {
      const res = await request(app)
        .delete(`${BASE}/${DISCOUNT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });
  });
});
