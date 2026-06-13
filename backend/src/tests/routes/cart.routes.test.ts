/**
 * Tests de integración: rutas del carrito.
 *
 * Casos clave:
 *  - Todas las rutas requieren autenticación (router.use(authenticate))
 *  - El carrito se crea automáticamente si no existe (getCart)
 *  - Agregar un producto con cantidad 0 o negativa falla por Zod (422)
 *  - Stock insuficiente retorna 400 (BadRequestError del servicio)
 */

import { NotFoundError, BadRequestError } from '../../utils/errors';
import { mockCart } from '../helpers/mock-data';
import { customerToken } from '../helpers/auth.helper';

const mockGetCart    = jest.fn();
const mockAddItem    = jest.fn();
const mockUpdateItem = jest.fn();
const mockRemoveItem = jest.fn();
const mockClearCart  = jest.fn();

jest.mock('../../services/cart.service', () => ({
  CartService: jest.fn().mockImplementation(() => ({
    getCart:    mockGetCart,
    addItem:    mockAddItem,
    updateItem: mockUpdateItem,
    removeItem: mockRemoveItem,
    clearCart:  mockClearCart,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/cart';
// UUID válido requerido por AddCartItemDto (z.string().uuid()) en el body de POST /cart/items
const PRODUCT_ID = '11111111-1111-1111-1111-111111111111';

describe('Cart Routes', () => {

  // ── GET /cart ───────────────────────────────────────────────────────────────

  describe('GET /cart', () => {
    it('200: devuelve el carrito con ítems, total y itemCount', async () => {
      mockGetCart.mockResolvedValue(mockCart);

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('items');
      expect(res.body.data).toHaveProperty('total');
      expect(res.body.data).toHaveProperty('itemCount');
    });

    it('401: rechaza sin token de autenticación', async () => {
      const res = await request(app).get(BASE);

      expect(res.status).toBe(401);
    });
  });

  // ── POST /cart/items ────────────────────────────────────────────────────────

  describe('POST /cart/items', () => {
    const validBody = { productId: PRODUCT_ID, quantity: 2 };

    it('200: agrega un producto al carrito y retorna el carrito actualizado', async () => {
      mockAddItem.mockResolvedValue(mockCart);

      const res = await request(app)
        .post(`${BASE}/items`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('items');
    });

    it('404: falla si el producto no existe', async () => {
      mockAddItem.mockRejectedValue(new NotFoundError('Product'));

      const res = await request(app)
        .post(`${BASE}/items`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(404);
    });

    it('400: falla si no hay stock suficiente', async () => {
      mockAddItem.mockRejectedValue(new BadRequestError('Insufficient stock'));

      const res = await request(app)
        .post(`${BASE}/items`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(400);
    });

    it('422: falla si la cantidad es 0 o negativa', async () => {
      const res = await request(app)
        .post(`${BASE}/items`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ productId: PRODUCT_ID, quantity: 0 });

      expect(res.status).toBe(422);
    });

    it('422: falla si falta el productId', async () => {
      const res = await request(app)
        .post(`${BASE}/items`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(422);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).post(`${BASE}/items`).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── PUT /cart/items/:productId ──────────────────────────────────────────────

  describe('PUT /cart/items/:productId', () => {
    it('200: actualiza la cantidad de un ítem en el carrito', async () => {
      mockUpdateItem.mockResolvedValue({ ...mockCart, total: 4500 });

      const res = await request(app)
        .put(`${BASE}/items/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 3 });

      expect(res.status).toBe(200);
    });

    it('400: falla si no hay stock suficiente para la nueva cantidad', async () => {
      mockUpdateItem.mockRejectedValue(new BadRequestError('Insufficient stock'));

      const res = await request(app)
        .put(`${BASE}/items/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 9999 });

      expect(res.status).toBe(400);
    });

    it('404: falla si el ítem no está en el carrito', async () => {
      mockUpdateItem.mockRejectedValue(new NotFoundError('Cart item'));

      const res = await request(app)
        .put(`${BASE}/items/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(404);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app)
        .put(`${BASE}/items/${PRODUCT_ID}`)
        .send({ quantity: 1 });

      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /cart/items/:productId ───────────────────────────────────────────

  describe('DELETE /cart/items/:productId', () => {
    it('200: elimina un ítem del carrito y retorna el carrito actualizado', async () => {
      mockRemoveItem.mockResolvedValue({ ...mockCart, items: [], total: 0, itemCount: 0 });

      const res = await request(app)
        .delete(`${BASE}/items/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.items).toHaveLength(0);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).delete(`${BASE}/items/${PRODUCT_ID}`);

      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /cart ────────────────────────────────────────────────────────────

  describe('DELETE /cart', () => {
    it('204: vacía el carrito completamente', async () => {
      mockClearCart.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(BASE)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(204);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app).delete(BASE);

      expect(res.status).toBe(401);
    });
  });
});
