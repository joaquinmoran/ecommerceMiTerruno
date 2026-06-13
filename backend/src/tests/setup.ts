/**
 * Variables de entorno de testing.
 * Este archivo se ejecuta ANTES de que cualquier módulo de la app sea importado
 * (configurado en jest.config.ts → setupFiles). Así, env.ts lee los valores correctos
 * cuando construye el objeto 'env' al cargarse por primera vez.
 *
 * Notas importantes:
 * - BCRYPT_SALT_ROUNDS=1 acelera los tests de contraseñas al mínimo de rondas posible.
 * - RATE_LIMIT_MAX=10000 evita que el rate limiter interfiera con los tests en paralelo.
 * - Los secrets JWT deben coincidir con los usados en auth.helper.ts para que los tokens sean válidos.
 */
process.env.NODE_ENV = 'test';
process.env.PORT = '3001';
process.env.API_PREFIX = '/api/v1';

process.env.JWT_ACCESS_SECRET = 'test-access-secret-at-least-32-chars-long!!';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-chars-long!!';
process.env.JWT_ACCESS_EXPIRES_IN = '1h';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '5432';
process.env.DB_NAME = 'winesdb_test';
process.env.DB_USER = 'test';
process.env.DB_PASSWORD = 'test';
process.env.DB_POOL_MAX = '1';

process.env.BCRYPT_SALT_ROUNDS = '1';
process.env.RATE_LIMIT_WINDOW_MS = '900000';
process.env.RATE_LIMIT_MAX = '10000';