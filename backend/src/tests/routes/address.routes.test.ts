/**
 * Tests de integración: rutas de direcciones.
 *
 * Casos clave:
 *  - Todas las rutas requieren autenticación (router.use(authenticate))
 *  - assertOwnership en el servicio impide que un usuario modifique la dirección de otro (403)
 *  - PATCH /:id/default actualiza la dirección predeterminada del usuario
 */

import { NotFoundError, ForbiddenError } from '../../utils/errors';
import { mockAddress } from '../helpers/mock-data';
import { customerToken, otherCustomerToken } from '../helpers/auth.helper';

const mockGetMyAddresses    = jest.fn();
const mockCreateAddress     = jest.fn();
const mockUpdateAddress     = jest.fn();
const mockDeleteAddress     = jest.fn();
const mockSetDefaultAddress = jest.fn();

jest.mock('../../services/address.service', () => ({
  AddressService: jest.fn().mockImplementation(() => ({
    getMyAddresses:    mockGetMyAddresses,
    createAddress:     mockCreateAddress,
    updateAddress:     mockUpdateAddress,
    deleteAddress:     mockDeleteAddress,
    setDefaultAddress: mockSetDefaultAddress,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/addresses';
const ADDRESS_ID = 'addr-uuid-1111-1111-1111-111111111111';

describe('Address Routes', () => {

  // ── GET /addresses ───────────────────────────────────────────────────────────

  describe('GET /addresses', () => {
    it('200: devuelve las direcciones del usuario autenticado', async () => {
      mockGetMyAddresses.mockResolvedValue([mockAddress]);

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data[0]).toHaveProperty('isDefault');
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).get(BASE);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /addresses ──────────────────────────────────────────────────────────

  describe('POST /addresses', () => {
    const validBody = {
      label: 'Trabajo',
      street: 'Av. 9 de Julio 2000',
      city: 'Buenos Aires',
      state: 'CABA',
      country: 'Argentina',
      zipCode: '1043',
    };

    it('201: crea una nueva dirección para el usuario autenticado', async () => {
      mockCreateAddress.mockResolvedValue({ ...mockAddress, label: 'Trabajo', isDefault: false });

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('label');
      expect(res.body.data).toHaveProperty('street');
    });

    it('422: falla si faltan campos obligatorios', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ label: 'Sin campos' });

      expect(res.status).toBe(422);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).post(BASE).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── PUT /addresses/:id ───────────────────────────────────────────────────────

  describe('PUT /addresses/:id', () => {
    it('200: el usuario actualiza su propia dirección', async () => {
      mockUpdateAddress.mockResolvedValue({ ...mockAddress, street: 'Corrientes 999' });

      const res = await request(app)
        .put(`${BASE}/${ADDRESS_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ street: 'Corrientes 999' });

      expect(res.status).toBe(200);
    });

    it('403: falla si el usuario intenta modificar la dirección de otro', async () => {
      mockUpdateAddress.mockRejectedValue(
        new ForbiddenError('Address does not belong to you')
      );

      const res = await request(app)
        .put(`${BASE}/${ADDRESS_ID}`)
        .set('Authorization', `Bearer ${otherCustomerToken}`)
        .send({ street: 'Hack 123' });

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si la dirección no existe', async () => {
      mockUpdateAddress.mockRejectedValue(new NotFoundError('Address'));

      const res = await request(app)
        .put(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ street: 'Test 456' });

      expect(res.status).toBe(404);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app)
        .put(`${BASE}/${ADDRESS_ID}`)
        .send({ street: 'Test' });

      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /addresses/:id ────────────────────────────────────────────────────

  describe('DELETE /addresses/:id', () => {
    it('204: el usuario elimina su propia dirección', async () => {
      mockDeleteAddress.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${ADDRESS_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(204);
    });

    it('403: falla si el usuario intenta eliminar la dirección de otro', async () => {
      mockDeleteAddress.mockRejectedValue(
        new ForbiddenError('Address does not belong to you')
      );

      const res = await request(app)
        .delete(`${BASE}/${ADDRESS_ID}`)
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).delete(`${BASE}/${ADDRESS_ID}`);

      expect(res.status).toBe(401);
    });
  });

  // ── PATCH /addresses/:id/default ─────────────────────────────────────────────

  describe('PATCH /addresses/:id/default', () => {
    it('200: marca la dirección como predeterminada y desmarca las demás', async () => {
      mockSetDefaultAddress.mockResolvedValue(undefined);

      const res = await request(app)
        .patch(`${BASE}/${ADDRESS_ID}/default`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.message).toMatch(/default address updated/i);
    });

    it('403: falla si la dirección no pertenece al usuario autenticado', async () => {
      mockSetDefaultAddress.mockRejectedValue(
        new ForbiddenError('Address does not belong to you')
      );

      const res = await request(app)
        .patch(`${BASE}/${ADDRESS_ID}/default`)
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).patch(`${BASE}/${ADDRESS_ID}/default`);

      expect(res.status).toBe(401);
    });
  });
});
