/**
 * Representa un refresh token almacenado en base de datos.
 * Guardar los tokens en BD permite revocarlos de forma individual (logout)
 * o masiva (por usuario), algo que no es posible solo con JWT stateless.
 * Los tokens expirados se pueden limpiar periódicamente con deleteExpired().
 */
export interface RefreshToken {
  id: string;
  userId: string;
  token: string;      // JWT firmado con el refresh secret
  expiresAt: Date;    // Fecha de vencimiento; la BD filtra tokens expirados en las consultas
  createdAt: Date;
}
