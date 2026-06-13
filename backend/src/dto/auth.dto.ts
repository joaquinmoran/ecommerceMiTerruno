import { z } from 'zod';

/**
 * DTO para el registro de un nuevo usuario.
 * La contraseña requiere al menos 8 caracteres, una mayúscula y un número
 * para garantizar un nivel mínimo de seguridad.
 */
export const RegisterDto = z.object({
  email: z.string().email('Invalid email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  firstName: z.string().min(1).max(100).trim(),
  lastName: z.string().min(1).max(100).trim(),
  phone: z.string().max(20).trim().optional(),
});

// DTO para el inicio de sesión con email y contraseña
export const LoginDto = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

// DTO para renovar el access token utilizando el refresh token vigente
export const RefreshTokenDto = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

export type RegisterDto = z.infer<typeof RegisterDto>;
export type LoginDto = z.infer<typeof LoginDto>;
export type RefreshTokenDto = z.infer<typeof RefreshTokenDto>;
