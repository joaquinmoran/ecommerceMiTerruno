// Parámetros de paginación calculados a partir de la petición HTTP
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number; // Calculado como (page - 1) * limit, listo para usar en SQL OFFSET
}

// Metadata de paginación incluida en las respuestas de listados
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;      // Total de registros en la BD (sin paginar)
  totalPages: number; // Cantidad de páginas disponibles
}

/**
 * Parsea y normaliza los parámetros de paginación recibidos como query params.
 * Acepta valores desconocidos y los convierte de forma segura:
 * - page mínimo: 1
 * - limit mínimo: 1, máximo: 100 (para evitar consultas excesivamente grandes)
 * - Si el valor no es un número válido, usa el valor por defecto (1 y 20 respectivamente)
 */
export function parsePagination(
  rawPage: unknown,
  rawLimit: unknown
): PaginationParams {
  const page = Math.max(1, parseInt(String(rawPage ?? 1), 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(String(rawLimit ?? 20), 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
}

// Construye el objeto de metadata de paginación a partir de los parámetros y el total de registros
export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.ceil(total / limit) };
}
