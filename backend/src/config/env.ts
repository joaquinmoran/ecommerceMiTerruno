import dotenv from 'dotenv';
dotenv.config();

// Lanza un error al iniciar si falta una variable de entorno obligatoria
function required(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

// Devuelve la variable de entorno o el valor por defecto si no está definida
function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

/**
 * Objeto centralizado con toda la configuración de la aplicación.
 * Al leer variables de entorno aquí y tiparlas, el resto del código
 * nunca accede a process.env directamente y siempre trabaja con tipos correctos.
 */
export const env = {
  nodeEnv: optional('NODE_ENV', 'development'),
  port: parseInt(optional('PORT', '3000'), 10),
  apiPrefix: optional('API_PREFIX', '/api/v1'),

  db: {
    // Cadena de conexión completa (Neon, Render, etc.). Si está definida,
    // tiene prioridad sobre las variables individuales abajo.
    url: process.env.DATABASE_URL,
    // TLS requerido por la mayoría de los Postgres administrados (Neon, Render).
    ssl: optional('DB_SSL', 'false') === 'true',
    host: optional('DB_HOST', 'localhost'),
    port: parseInt(optional('DB_PORT', '5432'), 10),
    name: optional('DB_NAME', 'winesdb'),
    user: optional('DB_USER', 'joaquinmoran'),
    password: optional('DB_PASSWORD', 'Joaco1324'),
    poolMax: parseInt(optional('DB_POOL_MAX', '10'), 10),
    idleTimeout: parseInt(optional('DB_POOL_IDLE_TIMEOUT', '30000'), 10),
    connectionTimeout: parseInt(optional('DB_POOL_CONN_TIMEOUT', '2000'), 10),
  },

  jwt: {
    accessSecret: required('JWT_ACCESS_SECRET'),
    refreshSecret: required('JWT_REFRESH_SECRET'),
    accessExpiresIn: optional('JWT_ACCESS_EXPIRES_IN', '15m'),  // Duración del access token
    refreshExpiresIn: optional('JWT_REFRESH_EXPIRES_IN', '7d'), // Duración del refresh token
  },

  bcryptSaltRounds: parseInt(optional('BCRYPT_SALT_ROUNDS', '12'), 10),

  rateLimit: {
    windowMs: parseInt(optional('RATE_LIMIT_WINDOW_MS', '900000'), 10), // Ventana de 15 minutos
    max: parseInt(optional('RATE_LIMIT_MAX', '100'), 10), // Máx. requests por IP en la ventana
  },
} as const;
