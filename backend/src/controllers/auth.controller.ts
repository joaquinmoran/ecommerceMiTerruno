import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { RegisterDto, LoginDto, RefreshTokenDto } from '../dto/auth.dto';
import { sendSuccess, sendCreated } from '../utils/api-response';

const authService = new AuthService();

// Registra un nuevo usuario con email y contraseña. Devuelve el perfil público y los tokens JWT.
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = RegisterDto.parse(req.body);
    const result = await authService.register(dto);
    sendCreated(res, result);
  } catch (err) {
    next(err);
  }
}

// Autentica un usuario con email y contraseña. Devuelve access token (15min) y refresh token (7d).
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = LoginDto.parse(req.body);
    const result = await authService.login(dto);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}

// Renueva el access token usando un refresh token válido. Implementa rotación: invalida el token
// anterior y emite uno nuevo para prevenir reutilización de tokens robados.
export async function refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken } = RefreshTokenDto.parse(req.body);
    const tokens = await authService.refresh(refreshToken);
    sendSuccess(res, tokens);
  } catch (err) {
    next(err);
  }
}

// Invalida el refresh token en la base de datos, cerrando la sesión del usuario.
// El access token expira solo por TTL; no existe lista de revocación para access tokens.
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { refreshToken } = RefreshTokenDto.parse(req.body);
    await authService.logout(refreshToken);
    sendSuccess(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}
