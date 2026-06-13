/**
 * Clase base para todos los errores operacionales de la aplicación.
 * Al extender Error con un statusCode, el manejador global puede convertir
 * cualquier AppError directamente en una respuesta HTTP con el código correcto.
 *
 * isOperational distingue errores esperados (de negocio) de errores de programación:
 * los primeros se muestran al cliente; los segundos se loguean y devuelven 500.
 */
export class AppError extends Error {
  constructor(
    public readonly message: string,
    public readonly statusCode: number,
    public readonly isOperational: boolean = true
  ) {
    super(message);
    Object.setPrototypeOf(this, new.target.prototype);
    Error.captureStackTrace(this, this.constructor);
  }
}

// Recurso no encontrado en la base de datos → HTTP 404
export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404);
  }
}

// Credenciales inválidas o token inexistente/expirado → HTTP 401
export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401);
  }
}

// Usuario autenticado pero sin permisos suficientes para la operación → HTTP 403
export class ForbiddenError extends AppError {
  constructor(message = 'Insufficient permissions') {
    super(message, 403);
  }
}

// Datos de entrada inválidos o reglas de negocio incumplidas → HTTP 400
export class BadRequestError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

// Intento de crear un recurso que ya existe (ej: email duplicado, SKU repetido) → HTTP 409
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

// Entidad semánticamente incorrecta (alternativa a BadRequestError para errores de validación) → HTTP 422
export class UnprocessableEntityError extends AppError {
  constructor(message: string) {
    super(message, 422);
  }
}
