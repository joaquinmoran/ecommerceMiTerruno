import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/api-response';

/**
 * Fábrica de middlewares de autorización por rol.
 * Recibe uno o más roles permitidos y devuelve un middleware que verifica
 * que el usuario autenticado (req.user) tenga alguno de esos roles.
 *
 * Debe usarse SIEMPRE después del middleware `authenticate`, ya que depende
 * de que req.user esté cargado.
 *
 * Ejemplo de uso:
 *   router.delete('/:id', authenticate, requireRole('admin'), deleteUser)
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      sendError(res, 'Authentication required', 401);
      return;
    }
    if (!roles.includes(req.user.role)) {
      sendError(res, 'Insufficient permissions', 403);
      return;
    }
    next();
  };
}

// Atajo para el caso más común: restringir un endpoint exclusivamente al rol 'admin'
export const requireAdmin = requireRole('admin');
