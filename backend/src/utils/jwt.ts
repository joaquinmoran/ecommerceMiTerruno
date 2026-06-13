import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';

/**
 * Estructura del payload incluido en todos los tokens JWT.
 * - sub: ID del usuario (subject estándar de JWT)
 * - email y role: datos de conveniencia para no consultar la BD en cada request
 * - iat / exp: campos estándar JWT (issued at / expiration), opcionales porque los agrega la librería
 */
export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Genera un access token de corta duración (por defecto 15 minutos).
 * Se usa para autenticar cada request HTTP.
 */
export function signAccessToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  } as SignOptions);
}

/**
 * Genera un refresh token de larga duración (por defecto 7 días).
 * Se almacena en la BD para permitir su revocación explícita (logout).
 */
export function signRefreshToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
  return jwt.sign(payload, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
  } as SignOptions);
}

// Verifica y decodifica un access token. Lanza JsonWebTokenError si es inválido o expirado.
export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwt.accessSecret) as JwtPayload;
}

// Verifica y decodifica un refresh token. Lanza JsonWebTokenError si es inválido o expirado.
export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, env.jwt.refreshSecret) as JwtPayload;
}

// Decodifica el token SIN verificar la firma (útil para leer claims sin validar)
export function decodeToken(token: string): JwtPayload | null {
  return jwt.decode(token) as JwtPayload | null;
}

/**
 * Calcula la fecha de expiración del refresh token a partir del valor configurado en .env.
 * Se usa para guardar la fecha de vencimiento en la tabla refresh_tokens.
 */
export function getRefreshTokenExpiryDate(): Date {
  const days = parseInt(env.jwt.refreshExpiresIn.replace('d', ''), 10);
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
}
