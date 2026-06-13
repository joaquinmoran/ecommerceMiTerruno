/**
 * Tests de integración: rutas de productos.
 *
 * Casos clave:
 *  - GET / y GET /:id son públicos (catálogo accesible sin login)
 *  - GET / soporta query params de filtro (Zod con z.coerce)
 *  - CRUD y gestión de stock/imágenes son exclusivos de admin
 *  - SKU duplicado genera 409
 */

import { NotFoundError, ConflictError } from '../../utils/errors';
import { mockProduct, mockProductImage, mockPaginationMeta } from '../helpers/mock-data';
import { adminToken, customerToken } from '../helpers/auth.helper';

const mockGetAll      = jest.fn();
const mockGetById     = jest.fn();
const mockCreate      = jest.fn();
const mockUpdate      = jest.fn();
const mockUpdateStock = jest.fn();
const mockDelete      = jest.fn();
const mockAddImage    = jest.fn();

jest.mock('../../services/product.service', () => ({
  ProductService: jest.fn().mockImplementation(() => ({
    getAll:       mockGetAll,
    getById:      mockGetById,
    create:       mockCreate,
    update:       mockUpdate,
    updateStock:  mockUpdateStock,
    delete:       mockDelete,
    addImage:     mockAddImage,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/products';

describe('Product Routes', () => {

  // ── GET /products ───────────────────────────────────────────────────────────

  describe('GET /products', () => {
    it('200: devuelve el catálogo paginado sin autenticación', async () => {
      mockGetAll.mockResolvedValue({ products: [mockProduct], meta: mockPaginationMeta });

      const res = await request(app).get(BASE);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('meta');
    });

    it('200: acepta query params de filtro válidos', async () => {
      mockGetAll.mockResolvedValue({ products: [], meta: { ...mockPaginationMeta, total: 0 } });

      const res = await request(app)
        .get(BASE)
        .query({ page: '1', limit: '5', minPrice: '500', maxPrice: '3000' });

      expect(res.status).toBe(200);
    });
  });

  // ── GET /products/:id ───────────────────────────────────────────────────────

  describe('GET /products/:id', () => {
    it('200: devuelve el detalle de un producto con imágenes y métricas', async () => {
      mockGetById.mockResolvedValue(mockProduct);

      const res = await request(app).get(`${BASE}/${mockProduct.id}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('winery');
      expect(res.body.data).toHaveProperty('averageRating');
    });

    it('404: devuelve 404 si el producto no existe', async () => {
      mockGetById.mockRejectedValue(new NotFoundError('Product'));

      const res = await request(app).get(`${BASE}/id-inexistente`);

      expect(res.status).toBe(404);
    });
  });

  // ── POST /products (admin) ──────────────────────────────────────────────────

  describe('POST /products', () => {
    const validBody = {
      name: 'Torrontés 2023',
      price: 900,
      stock: 50,
      winery: 'Clos de los Siete',
      grapeVariety: 'Torrontés',
      region: 'Salta',
    };

    it('201: admin crea un producto con datos válidos', async () => {
      mockCreate.mockResolvedValue(mockProduct);

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('id');
    });

    it('409: falla si el SKU ya está en uso', async () => {
      mockCreate.mockRejectedValue(new ConflictError('SKU "MAL-RES-2020" already in use'));

      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, sku: 'MAL-RES-2020' });

      expect(res.status).toBe(409);
    });

    it('403: un cliente no puede crear productos', async () => {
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

    it('422: falla si faltan campos obligatorios (name, price, stock)', async () => {
      const res = await request(app)
        .post(BASE)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ winery: 'Test' });

      expect(res.status).toBe(422);
    });
  });

  // ── PUT /products/:id (admin) ───────────────────────────────────────────────

  describe('PUT /products/:id', () => {
    it('200: admin actualiza datos de un producto', async () => {
      mockUpdate.mockResolvedValue({ ...mockProduct, price: 2000 });

      const res = await request(app)
        .put(`${BASE}/${mockProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 2000 });

      expect(res.status).toBe(200);
    });

    it('404: devuelve 404 si el producto no existe', async () => {
      mockUpdate.mockRejectedValue(new NotFoundError('Product'));

      const res = await request(app)
        .put(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 999 });

      expect(res.status).toBe(404);
    });

    it('403: un cliente no puede actualizar productos', async () => {
      const res = await request(app)
        .put(`${BASE}/${mockProduct.id}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ price: 1 });

      expect(res.status).toBe(403);
    });
  });

  // ── PATCH /products/:id/stock (admin) ───────────────────────────────────────

  describe('PATCH /products/:id/stock', () => {
    it('200: admin actualiza el stock de un producto con valor absoluto', async () => {
      mockUpdateStock.mockResolvedValue(undefined);

      const res = await request(app)
        .patch(`${BASE}/${mockProduct.id}/stock`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stock: 200 });

      expect(res.status).toBe(200);
      expect(res.body.data.message).toMatch(/stock updated/i);
    });

    it('403: un cliente no puede modificar el stock', async () => {
      const res = await request(app)
        .patch(`${BASE}/${mockProduct.id}/stock`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ stock: 999 });

      expect(res.status).toBe(403);
    });

    it('422: falla si el stock es negativo', async () => {
      const res = await request(app)
        .patch(`${BASE}/${mockProduct.id}/stock`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ stock: -5 });

      expect(res.status).toBe(422);
    });
  });

  // ── DELETE /products/:id (admin) ────────────────────────────────────────────

  describe('DELETE /products/:id', () => {
    it('204: admin elimina un producto exitosamente', async () => {
      mockDelete.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${mockProduct.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it('404: devuelve 404 si el producto no existe', async () => {
      mockDelete.mockRejectedValue(new NotFoundError('Product'));

      const res = await request(app)
        .delete(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });

    it('403: un cliente no puede eliminar productos', async () => {
      const res = await request(app)
        .delete(`${BASE}/${mockProduct.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });
  });

  // ── POST /products/:id/images (admin) ───────────────────────────────────────

  describe('POST /products/:id/images', () => {
    it('201: admin agrega una imagen a un producto', async () => {
      mockAddImage.mockResolvedValue(mockProductImage);

      const res = await request(app)
        .post(`${BASE}/${mockProduct.id}/images`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ url: 'https://example.com/wine.jpg', isPrimary: true });

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('url');
    });

    it('403: un cliente no puede agregar imágenes', async () => {
      const res = await request(app)
        .post(`${BASE}/${mockProduct.id}/images`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ url: 'https://hack.com/img.jpg' });

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin autenticación', async () => {
      const res = await request(app)
        .post(`${BASE}/${mockProduct.id}/images`)
        .send({ url: 'https://example.com/wine.jpg' });

      expect(res.status).toBe(401);
    });

    it('404: devuelve 404 si el producto no existe', async () => {
      mockAddImage.mockRejectedValue(new NotFoundError('Product'));

      const res = await request(app)
        .post(`${BASE}/id-inexistente/images`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ url: 'https://example.com/wine.jpg' });

      expect(res.status).toBe(404);
    });

    it('422: falla si la URL está ausente o es inválida', async () => {
      const res = await request(app)
        .post(`${BASE}/${mockProduct.id}/images`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ altText: 'sin url' });

      expect(res.status).toBe(422);
    });
  });
});
