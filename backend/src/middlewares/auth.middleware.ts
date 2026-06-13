import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, JwtPayload } from '../utils/jwt';
import { sendError } from '../utils/api-response';

// Extiende el tipo Request de Express para incluir el payload del JWT una vez autenticado
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

/**
 * Middleware de autenticación JWT.
 *
 * Flujo:
 * 1. Lee el header Authorization y verifica que tenga el formato "Bearer <token>".
 * 2. Extrae y verifica el access token con el secret correspondiente.
 * 3. Si el token es válido, adjunta el payload decodificado en req.user y llama a next().
 * 4. Si falta el header o el token es inválido/expirado, responde con 401.
 *
 * Debe aplicarse antes de cualquier middleware que requiera saber quién es el usuario.
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    sendError(res, 'Authentication required', 401);
    return;
  }

  const token = authHeader.split(' ')[1];
  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    sendError(res, 'Invalid or expired token', 401);
  }
}
