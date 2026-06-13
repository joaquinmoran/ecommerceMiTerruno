/**
 * Tests de integración: rutas de reseñas.
 *
 * Casos clave:
 *  - GET /reviews/product/:productId es público (cualquiera puede leer reseñas)
 *  - Un usuario solo puede editar sus propias reseñas (403 si intenta editar la de otro)
 *  - Un admin puede eliminar cualquier reseña (moderación)
 *  - Crear dos reseñas para el mismo producto genera 409 (restricción UNIQUE en BD)
 */

import { NotFoundError, ConflictError, ForbiddenError } from '../../utils/errors';
import { mockReview, mockPaginationMeta } from '../helpers/mock-data';
import { adminToken, customerToken, otherCustomerToken } from '../helpers/auth.helper';

const mockGetProductReviews = jest.fn();
const mockCreateReview      = jest.fn();
const mockUpdateReview      = jest.fn();
const mockDeleteReview      = jest.fn();

jest.mock('../../services/review.service', () => ({
  ReviewService: jest.fn().mockImplementation(() => ({
    getProductReviews: mockGetProductReviews,
    createReview:      mockCreateReview,
    updateReview:      mockUpdateReview,
    deleteReview:      mockDeleteReview,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/reviews';
const PRODUCT_ID = 'prod-uuid-1111-1111-1111-111111111111';
const REVIEW_ID  = 'rev-uuid-1111-1111-1111-111111111111';

describe('Review Routes', () => {

  // ── GET /reviews/product/:productId ─────────────────────────────────────────

  describe('GET /reviews/product/:productId', () => {
    it('200: endpoint público — devuelve reseñas paginadas sin autenticación', async () => {
      mockGetProductReviews.mockResolvedValue({
        reviews: [mockReview],
        meta: mockPaginationMeta,
      });

      const res = await request(app).get(`${BASE}/product/${PRODUCT_ID}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('meta');
    });
  });

  // ── POST /reviews/product/:productId ────────────────────────────────────────

  describe('POST /reviews/product/:productId', () => {
    const validBody = { rating: 5, comment: 'Excelente vino, muy recomendable.' };

    it('201: usuario autenticado crea su reseña del producto', async () => {
      mockCreateReview.mockResolvedValue(mockReview);

      const res = await request(app)
        .post(`${BASE}/product/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.data).toHaveProperty('rating');
      expect(res.body.data).toHaveProperty('isVerifiedPurchase');
    });

    it('409: falla si el usuario ya tiene una reseña para ese producto', async () => {
      mockCreateReview.mockRejectedValue(
        new ConflictError('You have already reviewed this product')
      );

      const res = await request(app)
        .post(`${BASE}/product/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(409);
    });

    it('422: falla si el rating está fuera del rango 1–5', async () => {
      const res = await request(app)
        .post(`${BASE}/product/${PRODUCT_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rating: 6 });

      expect(res.status).toBe(422);
    });

    it('401: rechaza sin autenticación', async () => {
      const res = await request(app)
        .post(`${BASE}/product/${PRODUCT_ID}`)
        .send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── PUT /reviews/:id ─────────────────────────────────────────────────────────

  describe('PUT /reviews/:id', () => {
    const validBody = { rating: 4, comment: 'Muy bueno, pero un poco caro.' };

    it('200: el autor actualiza su propia reseña', async () => {
      mockUpdateReview.mockResolvedValue({ ...mockReview, rating: 4 });

      const res = await request(app)
        .put(`${BASE}/${REVIEW_ID}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.data.rating).toBe(4);
    });

    it('403: falla si un usuario intenta editar la reseña de otro', async () => {
      mockUpdateReview.mockRejectedValue(
        new ForbiddenError('You can only edit your own reviews')
      );

      const res = await request(app)
        .put(`${BASE}/${REVIEW_ID}`)
        .set('Authorization', `Bearer ${otherCustomerToken}`)
        .send(validBody);

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si la reseña no existe', async () => {
      mockUpdateReview.mockRejectedValue(new NotFoundError('Review'));

      const res = await request(app)
        .put(`${BASE}/id-inexistente`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(404);
    });

    it('401: rechaza sin autenticación', async () => {
      const res = await request(app).put(`${BASE}/${REVIEW_ID}`).send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── DELETE /reviews/:id ──────────────────────────────────────────────────────

  describe('DELETE /reviews/:id', () => {
    it('204: el autor elimina su propia reseña', async () => {
      mockDeleteReview.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${REVIEW_ID}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(204);
    });

    it('204: admin puede eliminar cualquier reseña (moderación)', async () => {
      mockDeleteReview.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${REVIEW_ID}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it('403: un cliente no puede eliminar la reseña de otro usuario', async () => {
      mockDeleteReview.mockRejectedValue(
        new ForbiddenError('You can only delete your own reviews')
      );

      const res = await request(app)
        .delete(`${BASE}/${REVIEW_ID}`)
        .set('Authorization', `Bearer ${otherCustomerToken}`);

      expect(res.status).toBe(403);
    });

    it('401: rechaza sin autenticación', async () => {
      const res = await request(app).delete(`${BASE}/${REVIEW_ID}`);

      expect(res.status).toBe(401);
    });
  });
});
