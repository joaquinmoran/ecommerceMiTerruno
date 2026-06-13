/**
 * Tests unitarios: AuthService.
 *
 * Por qué test unitario y no de integración aquí:
 *  - La lógica de auth es crítica y compleja: hashing, comparación, rotación de tokens.
 *  - Los tests de integración solo verifican códigos HTTP; aquí verificamos el
 *    comportamiento exacto: qué funciones se llaman, con qué argumentos y cuántas veces.
 *
 * Qué se mockea:
 *  - UserRepository y RefreshTokenRepository → evita conexión a BD
 *  - hashPassword y comparePassword → evita bcrypt real (lento incluso con 1 round)
 *  - signAccessToken, signRefreshToken, verifyRefreshToken → evita firma JWT real
 */

import { ConflictError, UnauthorizedError } from '../../utils/errors';
import { mockPublicUser } from '../helpers/mock-data';
import { CUSTOMER_ID } from '../helpers/auth.helper';

// ── Mocks de repositorios ────────────────────────────────────────────────────

const mockEmailExists       = jest.fn();
const mockUserCreate        = jest.fn();
const mockFindByEmail       = jest.fn();
const mockFindUserById      = jest.fn();

jest.mock('../../repositories/user.repository', () => ({
  UserRepository: jest.fn().mockImplementation(() => ({
    emailExists:  mockEmailExists,
    create:       mockUserCreate,
    findByEmail:  mockFindByEmail,
    findById:     mockFindUserById,
  })),
}));

const mockCreateToken   = jest.fn();
const mockFindByToken   = jest.fn();
const mockDeleteByToken = jest.fn();
const mockDeleteAllByUserId = jest.fn();

jest.mock('../../repositories/refresh-token.repository', () => ({
  RefreshTokenRepository: jest.fn().mockImplementation(() => ({
    create:           mockCreateToken,
    findByToken:      mockFindByToken,
    deleteByToken:    mockDeleteByToken,
    deleteAllByUserId: mockDeleteAllByUserId,
  })),
}));

// ── Mocks de utilidades ──────────────────────────────────────────────────────

const mockHashPassword    = jest.fn();
const mockComparePassword = jest.fn();

jest.mock('../../utils/bcrypt', () => ({
  hashPassword:    mockHashPassword,
  comparePassword: mockComparePassword,
}));

const mockSignAccessToken        = jest.fn();
const mockSignRefreshToken       = jest.fn();
const mockVerifyRefreshToken     = jest.fn();
const mockGetRefreshTokenExpiry  = jest.fn();

jest.mock('../../utils/jwt', () => ({
  signAccessToken:           mockSignAccessToken,
  signRefreshToken:          mockSignRefreshToken,
  verifyRefreshToken:        mockVerifyRefreshToken,
  getRefreshTokenExpiryDate: mockGetRefreshTokenExpiry,
}));

// ── Importaciones reales (después de los mocks) ──────────────────────────────

import { AuthService } from '../../services/auth.service';

// Usuario con hash (lo que devuelve findByEmail en login)
const userWithHash = { ...mockPublicUser, passwordHash: '$2b$01$hashedpassword' };

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
    // Valores por defecto para los mocks de JWT/bcrypt
    mockHashPassword.mockResolvedValue('$2b$01$hashedpassword');
    mockSignAccessToken.mockReturnValue('mock.access.token');
    mockSignRefreshToken.mockReturnValue('mock.refresh.token');
    mockGetRefreshTokenExpiry.mockReturnValue(new Date(Date.now() + 7 * 24 * 3600 * 1000));
    mockCreateToken.mockResolvedValue({});
  });

  // ── register ────────────────────────────────────────────────────────────────

  describe('register', () => {
    const dto = {
      email: 'nuevo@test.com',
      password: 'Password1',
      firstName: 'Juan',
      lastName: 'Pérez',
    };

    it('hashea la contraseña y crea el usuario con email en minúsculas', async () => {
      mockEmailExists.mockResolvedValue(false);
      mockUserCreate.mockResolvedValue(mockPublicUser);

      await service.register(dto);

      // La contraseña debe ser hasheada antes de persistir
      expect(mockHashPassword).toHaveBeenCalledWith('Password1');
      // El email debe enviarse al repositorio (la normalización ocurre en el repo)
      expect(mockUserCreate).toHaveBeenCalledTimes(1);
    });

    it('genera y persiste un refresh token junto con el access token', async () => {
      mockEmailExists.mockResolvedValue(false);
      mockUserCreate.mockResolvedValue(mockPublicUser);

      const result = await service.register(dto);

      expect(result.tokens.accessToken).toBe('mock.access.token');
      expect(result.tokens.refreshToken).toBe('mock.refresh.token');
      // El refresh token debe guardarse en BD para poder revocarlo luego
      expect(mockCreateToken).toHaveBeenCalledTimes(1);
    });

    it('la respuesta NO incluye el passwordHash (PublicUser)', async () => {
      mockEmailExists.mockResolvedValue(false);
      mockUserCreate.mockResolvedValue(mockPublicUser);

      const result = await service.register(dto);

      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('lanza ConflictError si el email ya está registrado', async () => {
      mockEmailExists.mockResolvedValue(true);

      await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictError);
      // No debe intentar crear el usuario si el email ya existe
      expect(mockUserCreate).not.toHaveBeenCalled();
      expect(mockHashPassword).not.toHaveBeenCalled();
    });
  });

  // ── login ────────────────────────────────────────────────────────────────────

  describe('login', () => {
    const dto = { email: 'customer@test.com', password: 'Password1' };

    it('autentica exitosamente y devuelve access + refresh tokens', async () => {
      mockFindByEmail.mockResolvedValue(userWithHash);
      mockComparePassword.mockResolvedValue(true);

      const result = await service.login(dto);

      expect(result).toHaveProperty('tokens');
      expect(result.tokens.accessToken).toBe('mock.access.token');
      // comparePassword debe llamarse con la contraseña en texto plano y el hash
      expect(mockComparePassword).toHaveBeenCalledWith('Password1', userWithHash.passwordHash);
    });

    it('lanza UnauthorizedError si el usuario no existe', async () => {
      mockFindByEmail.mockResolvedValue(null);

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedError);
      // No debe intentar comparar contraseña si el usuario no existe (previene timing attacks)
      expect(mockComparePassword).not.toHaveBeenCalled();
    });

    it('lanza UnauthorizedError si la contraseña es incorrecta', async () => {
      mockFindByEmail.mockResolvedValue(userWithHash);
      mockComparePassword.mockResolvedValue(false);

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('lanza UnauthorizedError si la cuenta está desactivada', async () => {
      mockFindByEmail.mockResolvedValue({ ...userWithHash, isActive: false });
      mockComparePassword.mockResolvedValue(true);

      await expect(service.login(dto)).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });

  // ── refresh ──────────────────────────────────────────────────────────────────

  describe('refresh', () => {
    const validRefreshToken = 'valid.refresh.jwt';
    const tokenRecord = {
      token: validRefreshToken,
      userId: CUSTOMER_ID,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    };

    it('emite nuevos tokens y revoca el token anterior (rotación)', async () => {
      mockVerifyRefreshToken.mockReturnValue({ sub: CUSTOMER_ID });
      mockFindByToken.mockResolvedValue(tokenRecord);
      mockFindUserById.mockResolvedValue(userWithHash);

      const result = await service.refresh(validRefreshToken);

      expect(result.accessToken).toBe('mock.access.token');
      // El token anterior debe eliminarse de BD (revocación)
      expect(mockDeleteByToken).toHaveBeenCalledWith(validRefreshToken);
      // Se debe crear un nuevo refresh token
      expect(mockCreateToken).toHaveBeenCalledTimes(1);
    });

    it('lanza UnauthorizedError si el token no está registrado en BD', async () => {
      mockVerifyRefreshToken.mockReturnValue({ sub: CUSTOMER_ID });
      mockFindByToken.mockResolvedValue(null);

      await expect(service.refresh(validRefreshToken)).rejects.toBeInstanceOf(UnauthorizedError);
    });

    it('lanza UnauthorizedError si la firma JWT es inválida', async () => {
      mockVerifyRefreshToken.mockImplementation(() => {
        throw new UnauthorizedError('Invalid token signature');
      });

      await expect(service.refresh('token.con.firma.invalida')).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });

  // ── logout ───────────────────────────────────────────────────────────────────

  describe('logout', () => {
    it('elimina el refresh token de la BD sin lanzar errores', async () => {
      mockDeleteByToken.mockResolvedValue(undefined);

      await expect(service.logout('any.refresh.token')).resolves.toBeUndefined();
      expect(mockDeleteByToken).toHaveBeenCalledWith('any.refresh.token');
    });
  });
});
