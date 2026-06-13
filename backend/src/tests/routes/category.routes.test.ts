/**
 * Tests de integración: rutas de categorías.
 *
 * Casos clave:
 *  - GET / y GET /:id son públicos (no requieren token)
 *  - POST, PUT, DELETE requieren admin
 *  - Un slug duplicado genera 409 (ConflictError)
 *  - La respuesta de GET / devuelve un árbol jerárquico (CategoryWithChildren[])
 */

import { NotFoundError, ConflictError } from '../../utils/errors';
import { mockCategory, mockCategoryWithChildren } from '../helpers/mock-data';
import { adminToken, customerToken } from '../helpers/auth.helper';

const mockGetAll    = jest.fn();
const mockGetById   = jest.fn();
const mockCreate    = jest.fn();
const mockUpdate    = jest.fn();
const mockDelete    = jest.fn();

jest.mock('../../services/category.service', () => ({
  CategoryService: jest.fn().mockImplementation(() => ({
    getAll:   mockGetAll,
    getById:  mockGetById,
    create:   mockCreate,
    update:   mockUpdate,
    delete:   mockDelete,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/categories';

describe('Category Routes', () => {

  // ── GET /categories ─────────────────────────────────────────────────────────

  describe('GET /categories', () => {
    it('200: endpoint público — devuelve el árbol de categorías sin autenticación', async () => {
      mockGetAll.mockResolvedValue([mockCategoryWithChildren]);

      const res = await request(app).get(BASE);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // ── GET /categories/:id ──────────────────────────────────────────────────────

  describe('GET /categories/:id', () => {
    it('200: devuelve una categoría por ID sin autenticación', async () => {
      mockGetById.mockResolvedValue(mockCategory);

      const res = await request(app).get(`${BASE}/${mockCategory.id}`);

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe(mockCategory.name);
    });

    it('404: devuelve 404 si la categoría no existe', async () => {
      mockGetById.mockRejectedValue(new NotFoundError('Category'));

      const res = await request(app).get(`${BASE}/id-inexistente`);

      expect(res.status).toBe(404);
    });
  });

  // ── POST /categories ─────────────────────────────────────────────────────────

  describe('POST /categories', () => {
    const validBody = { name: 'Vinos Blancos', description: 'Los mejores vinos blancos' };

    it('201: admin crea una categoría con datos válidos', async () => {
      mockCreate.mockResolvedValue({ ...mockCategory, name: 'Vinos Blancos', slug: 'vinos-blancos' });

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data.slug).toBe('vinos-blancos');
    });

    it('409: falla si ya existe una categoría con el mismo nombre', async () => {
      mockCreate.mockRejectedValue(new ConflictError('Category "Vinos Blancos" already exists'));

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(409);
    });

    it('403: un cliente no puede crear categorías', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(403);
    });

    it('401: rechaza requests sin autenticación', async () => {
      const res = await request(app).post(BASE).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── PUT /categories/:id ──────────────────────────────────────────────────────

  describe('PUT /categories/:id', () => {
    it('200: admin actualiza el nombre de una categoría', async () => {
      mockUpdate.mockResolvedValue({ ...mockCategory, name: 'Tintos Premium' });

      const res = await request(app)
        .put(`${BASE}/${mockCategory.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Tintos Premium' });

      expect(res.status).toBe(200);
    });

    it('404: devuelve 404 si la categoría no existe', async () => {
      mockUpdate.mockRejectedValue(new NotFoundError('Category'));

      const res = await request(app)
        .put(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Test' });

      expect(res.status).toBe(404);
    });

    it('403: un cliente no puede actualizar categorías', async () => {
      const res = await request(app)
        .put(`${BASE}/${mockCategory.id}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ name: 'Hack' });

      expect(res.status).toBe(403);
    });
  });

  // ── DELETE /categories/:id ───────────────────────────────────────────────────

  describe('DELETE /categories/:id', () => {
    it('204: admin elimina una categoría exitosamente', async () => {
      mockDelete.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${mockCategory.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it('403: un cliente no puede eliminar categorías', async () => {
      const res = await request(app)
        .delete(`${BASE}/${mockCategory.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si la categoría no existe', async () => {
      mockDelete.mockRejectedValue(new NotFoundError('Category'));

      const res = await request(app)
        .delete(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });
});
