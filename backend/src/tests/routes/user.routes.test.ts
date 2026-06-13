/**
 * Tests de integración: rutas de usuarios.
 *
 * Casos clave verificados:
 *  - El middleware 'authenticate' rechaza requests sin token (401)
 *  - El middleware 'requireAdmin' rechaza clientes comunes (403)
 *  - Un admin no puede eliminarse a sí mismo (403 de negocio)
 *  - La actualización parcial de perfil respeta los campos del DTO
 */

import { NotFoundError, ForbiddenError, BadRequestError } from '../../utils/errors';
import { mockPublicUser, mockPublicAdmin, mockPaginationMeta } from '../helpers/mock-data';
import { adminToken, customerToken, ADMIN_ID } from '../helpers/auth.helper';

const mockGetMe          = jest.fn();
const mockUpdateMe       = jest.fn();
const mockChangePassword = jest.fn();
const mockGetAllUsers    = jest.fn();
const mockGetUserById    = jest.fn();
const mockAdminUpdate    = jest.fn();
const mockDeleteUser     = jest.fn();

jest.mock('../../services/user.service', () => ({
  UserService: jest.fn().mockImplementation(() => ({
    getMe:           mockGetMe,
    updateMe:        mockUpdateMe,
    changePassword:  mockChangePassword,
    getAllUsers:      mockGetAllUsers,
    getUserById:     mockGetUserById,
    adminUpdateUser: mockAdminUpdate,
    deleteUser:      mockDeleteUser,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/users';

describe('User Routes', () => {

  // ── GET /users/me ───────────────────────────────────────────────────────────

  describe('GET /users/me', () => {
    it('200: devuelve el perfil del usuario autenticado sin passwordHash', async () => {
      mockGetMe.mockResolvedValue(mockPublicUser);

      const res = await request(app)
        .get(`${BASE}/me`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('email');
      expect(res.body.data).not.toHaveProperty('passwordHash');
    });

    it('401: rechaza requests sin token de autenticación', async () => {
      const res = await request(app).get(`${BASE}/me`);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });
  });

  // ── PUT /users/me ───────────────────────────────────────────────────────────

  describe('PUT /users/me', () => {
    it('200: actualiza el perfil del usuario con datos válidos', async () => {
      mockUpdateMe.mockResolvedValue({ ...mockPublicUser, firstName: 'Actualizado' });

      const res = await request(app)
        .put(`${BASE}/me`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ firstName: 'Actualizado', lastName: 'Apellido' });

      expect(res.status).toBe(200);
      expect(res.body.data.firstName).toBe('Actualizado');
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app)
        .put(`${BASE}/me`)
        .send({ firstName: 'Test' });

      expect(res.status).toBe(401);
    });
  });

  // ── PATCH /users/me/password ────────────────────────────────────────────────

  describe('PATCH /users/me/password', () => {
    const validBody = { currentPassword: 'OldPass1', newPassword: 'NewPass1' };

    it('200: cambia la contraseña correctamente', async () => {
      mockChangePassword.mockResolvedValue(undefined);

      const res = await request(app)
        .patch(`${BASE}/me/password`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.data.message).toMatch(/password updated/i);
    });

    it('400: falla si la contraseña actual es incorrecta', async () => {
      mockChangePassword.mockRejectedValue(new BadRequestError('Current password is incorrect'));

      const res = await request(app)
        .patch(`${BASE}/me/password`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send(validBody);

      expect(res.status).toBe(400);
    });

    it('401: rechaza sin token', async () => {
      const res = await request(app)
        .patch(`${BASE}/me/password`)
        .send(validBody);

      expect(res.status).toBe(401);
    });
  });

  // ── GET /users (admin) ──────────────────────────────────────────────────────

  describe('GET /users', () => {
    it('200: admin recibe la lista paginada de usuarios', async () => {
      mockGetAllUsers.mockResolvedValue({ users: [mockPublicUser], meta: mockPaginationMeta });

      const res = await request(app)
        .get(BASE)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body).toHaveProperty('meta');
    });

    it('403: un cliente no puede acceder al listado de usuarios', async () => {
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

  // ── GET /users/:id (admin) ──────────────────────────────────────────────────

  describe('GET /users/:id', () => {
    it('200: admin obtiene el perfil de cualquier usuario', async () => {
      mockGetUserById.mockResolvedValue(mockPublicUser);

      const res = await request(app)
        .get(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });

    it('403: un cliente no puede ver el perfil de otro usuario', async () => {
      const res = await request(app)
        .get(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });

    it('404: devuelve 404 si el usuario no existe', async () => {
      mockGetUserById.mockRejectedValue(new NotFoundError('User'));

      const res = await request(app)
        .get(`${BASE}/no-existe-uuid`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });

  // ── PUT /users/:id (admin) ──────────────────────────────────────────────────

  describe('PUT /users/:id', () => {
    it('200: admin actualiza rol e isActive de un usuario', async () => {
      mockAdminUpdate.mockResolvedValue({ ...mockPublicUser, role: 'admin' });

      const res = await request(app)
        .put(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ role: 'admin', isActive: true });

      expect(res.status).toBe(200);
    });

    it('403: un cliente no puede modificar otros usuarios', async () => {
      const res = await request(app)
        .put(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ firstName: 'Hack' });

      expect(res.status).toBe(403);
    });
  });

  // ── DELETE /users/:id (admin) ───────────────────────────────────────────────

  describe('DELETE /users/:id', () => {
    it('204: admin elimina a otro usuario exitosamente', async () => {
      mockDeleteUser.mockResolvedValue(undefined);

      const res = await request(app)
        .delete(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
    });

    it('403: un admin no puede eliminarse a sí mismo', async () => {
      mockDeleteUser.mockRejectedValue(new ForbiddenError('Cannot delete your own account'));

      const res = await request(app)
        .delete(`${BASE}/${ADMIN_ID}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(403);
    });

    it('403: un cliente no puede eliminar usuarios', async () => {
      const res = await request(app)
        .delete(`${BASE}/${mockPublicUser.id}`)
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.status).toBe(403);
    });
  });
});
