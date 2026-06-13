import { Response } from 'express';

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Respuesta exitosa genérica. Incluye el campo meta de paginación cuando se provee.
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode = 200,
  meta?: PaginationMeta
): Response {
  const body: Record<string, unknown> = { success: true, data };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
}

// Respuesta de error. Incluye el campo errors con detalle de validación cuando se provee.
export function sendError(
  res: Response,
  message: string,
  statusCode = 500,
  errors?: unknown
): Response {
  const body: Record<string, unknown> = { success: false, message };
  if (errors) body.errors = errors;
  return res.status(statusCode).json(body);
}

// Atajo para respuestas 201 Created (recurso creado exitosamente).
export function sendCreated<T>(res: Response, data: T): Response {
  return sendSuccess(res, data, 201);
}

// Respuesta 204 No Content para operaciones de eliminación o actualizaciones sin cuerpo de respuesta.
export function sendNoContent(res: Response): Response {
  return res.status(204).send();
}
