import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/errors';
import { sendError } from '../utils/api-response';
import { env } from '../config/env';

/**
 * Manejador global de errores de Express (debe registrarse al final de la cadena de middlewares).
 *
 * Maneja tres categorías de errores:
 * 1. ZodError: errores de validación de DTOs → 422 con detalle de cada campo fallido.
 * 2. AppError: errores operacionales propios (NotFoundError, BadRequestError, etc.) → código HTTP del error.
 * 3. Errores de PostgreSQL:
 *    - Código 23505 (unique violation) → 409 Conflict
 *    - Código 23503 (foreign key violation) → 400 Bad Request
 * 4. Cualquier otro error inesperado → 500. En producción se oculta el mensaje técnico.
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  // Errores de validación Zod: se mapean a un array de { field, message }
  if (err instanceof ZodError) {
    sendError(
      res,
      'Validation failed',
      422,
      err.errors.map((e) => ({ field: e.path.join('.'), message: e.message }))
    );
    return;
  }

  // Errores operacionales lanzados intencionalmente desde los servicios
  if (err instanceof AppError) {
    sendError(res, err.message, err.statusCode);
    return;
  }

  // Violación de restricción UNIQUE en PostgreSQL (ej: email duplicado)
  if ((err as any).code === '23505') {
    sendError(res, 'A record with this data already exists', 409);
    return;
  }

  // Violación de clave foránea en PostgreSQL (ej: categoría inexistente)
  if ((err as any).code === '23503') {
    sendError(res, 'Referenced resource does not exist', 400);
    return;
  }

  console.error('[Unhandled Error]', err);

  // En producción no se expone el mensaje técnico del error para no filtrar información interna
  sendError(
    res,
    env.nodeEnv === 'production' ? 'Internal server error' : err.message,
    500
  );
}

// Responde 404 para cualquier ruta que no coincida con las rutas registradas
export function notFoundHandler(req: Request, res: Response): void {
  sendError(res, `Route ${req.method} ${req.path} not found`, 404);
}
