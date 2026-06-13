/**
 * Tests de integración: rutas de autenticación.
 *
 * Qué se testea aquí:
 *  - Validación de los DTOs de Zod (422 cuando los datos no cumplen el schema)
 *  - Comportamiento del controlador ante respuestas del servicio (mock)
 *  - Códigos de estado HTTP correctos para cada caso
 *
 * Qué NO se testea aquí (está cubierto en unit/auth.service.test.ts):
 *  - Lógica de negocio (hashing de contraseñas, comparación de tokens, etc.)
 *
 * Patrón de mocking: las variables empiezan con 'mock' para que ts-jest
 * las pueda referenciar dentro del factory de jest.mock() (hoisting quirk).
 */

import { ConflictError, UnauthorizedError } from '../../utils/errors';
import { mockPublicUser, mockTokens } from '../helpers/mock-data';

const mockRegister = jest.fn();
const mockLogin    = jest.fn();
const mockRefresh  = jest.fn();
const mockLogout   = jest.fn();

jest.mock('../../services/auth.service', () => ({
  AuthService: jest.fn().mockImplementation(() => ({
    register: mockRegister,
    login:    mockLogin,
    refresh:  mockRefresh,
    logout:   mockLogout,
  })),
}));

import request from 'supertest';
import app from '../../app';

const BASE = '/api/v1/auth';

describe('Auth Routes', () => {

  // ── POST /auth/register ─────────────────────────────────────────────────────

  describe('POST /auth/register', () => {
    const validBody = {
      email: 'nuevo@test.com',
      password: 'Password1',
      firstName: 'Juan',
      lastName: 'Pérez',
    };

    it('201: registra un usuario nuevo con datos válidos', async () => {
      mockRegister.mockResolvedValue({ user: mockPublicUser, tokens: mockTokens });

      const res = await request(app).post(`${BASE}/register`).send(validBody);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('user');
      expect(res.body.data).toHaveProperty('tokens');
      expect(res.body.data.user).not.toHaveProperty('passwordHash');
      expect(mockRegister).toHaveBeenCalledTimes(1);
    });

    it('409: falla si el email ya está registrado', async () => {
      mockRegister.mockRejectedValue(new ConflictError('Email already registered'));

      const res = await request(app).post(`${BASE}/register`).send(validBody);

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('422: falla si el email tiene formato inválido', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({ ...validBody, email: 'no-es-un-email' });

      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      // El servicio nunca debería ser llamado si Zod rechaza el input
      expect(mockRegister).not.toHaveBeenCalled();
    });

    it('422: falla si la contraseña no contiene mayúscula', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({ ...validBody, password: 'password1' });

      expect(res.status).toBe(422);
    });

    it('422: falla si la contraseña no contiene número', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({ ...validBody, password: 'Password' });

      expect(res.status).toBe(422);
    });

    it('422: falla si la contraseña tiene menos de 8 caracteres', async () => {
      const res = await request(app)
        .post(`${BASE}/register`)
        .send({ ...validBody, password: 'Pass1' });

      expect(res.status).toBe(422);
    });

    it('422: falla si el body está vacío', async () => {
      const res = await request(app).post(`${BASE}/register`).send({});

      expect(res.status).toBe(422);
    });
  });

  // ── POST /auth/login ────────────────────────────────────────────────────────

  describe('POST /auth/login', () => {
    const validBody = { email: 'test@test.com', password: 'Password1' };

    it('200: devuelve access y refresh token con credenciales válidas', async () => {
      mockLogin.mockResolvedValue({ user: mockPublicUser, tokens: mockTokens });

      const res = await request(app).post(`${BASE}/login`).send(validBody);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens).toHaveProperty('accessToken');
      expect(res.body.data.tokens).toHaveProperty('refreshToken');
    });

    it('401: falla si las credenciales son incorrectas', async () => {
      mockLogin.mockRejectedValue(new UnauthorizedError('Invalid credentials'));

      const res = await request(app).post(`${BASE}/login`).send(validBody);

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('422: falla si el email está ausente', async () => {
      const res = await request(app)
        .post(`${BASE}/login`)
        .send({ password: 'Password1' });

      expect(res.status).toBe(422);
    });

    it('422: falla si el body está vacío', async () => {
      const res = await request(app).post(`${BASE}/login`).send({});

      expect(res.status).toBe(422);
    });
  });

  // ── POST /auth/refresh ──────────────────────────────────────────────────────

  describe('POST /auth/refresh', () => {
    it('200: renueva los tokens con un refresh token válido', async () => {
      mockRefresh.mockResolvedValue(mockTokens);

      const res = await request(app)
        .post(`${BASE}/refresh`)
        .send({ refreshToken: 'valid.refresh.token' });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('accessToken');
      expect(res.body.data).toHaveProperty('refreshToken');
    });

    it('401: falla con un refresh token inválido o revocado', async () => {
      mockRefresh.mockRejectedValue(new UnauthorizedError('Invalid refresh token'));

      const res = await request(app)
        .post(`${BASE}/refresh`)
        .send({ refreshToken: 'token.invalido' });

      expect(res.status).toBe(401);
    });

    it('422: falla si no se envía el campo refreshToken', async () => {
      const res = await request(app).post(`${BASE}/refresh`).send({});

      expect(res.status).toBe(422);
    });
  });

  // ── POST /auth/logout ───────────────────────────────────────────────────────

  describe('POST /auth/logout', () => {
    it('200: cierra la sesión e invalida el refresh token en BD', async () => {
      mockLogout.mockResolvedValue(undefined);

      const res = await request(app)
        .post(`${BASE}/logout`)
        .send({ refreshToken: 'valid.refresh.token' });

      expect(res.status).toBe(200);
      expect(res.body.data.message).toMatch(/logged out/i);
      expect(mockLogout).toHaveBeenCalledWith('valid.refresh.token');
    });

    it('422: falla si no se envía el campo refreshToken', async () => {
      const res = await request(app).post(`${BASE}/logout`).send({});

      expect(res.status).toBe(422);
    });
  });
});
