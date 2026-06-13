/**
 * Utilidad para convertir las claves de los resultados de PostgreSQL (snake_case)
 * al formato camelCase que usa TypeScript/JavaScript.
 *
 * PostgreSQL devuelve columnas como "first_name", "created_at", "is_active", etc.
 * Estas funciones las transforman a "firstName", "createdAt", "isActive" automáticamente,
 * evitando tener que mapear cada campo de forma manual en los repositorios.
 */
type AnyObject = Record<string, unknown>;

// Convierte una sola clave de snake_case a camelCase (ej: "first_name" → "firstName")
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

// Convierte todas las claves de un objeto de snake_case a camelCase y lo tipifica como T
export function rowToCamel<T = AnyObject>(row: AnyObject): T {
  const result: AnyObject = {};
  for (const key of Object.keys(row)) {
    result[snakeToCamel(key)] = row[key];
  }
  return result as T;
}

// Aplica rowToCamel a un array de filas (resultado típico de una consulta SELECT)
export function rowsToCamel<T = AnyObject>(rows: AnyObject[]): T[] {
  return rows.map((r) => rowToCamel<T>(r));
}
