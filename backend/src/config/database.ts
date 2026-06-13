import { Pool, PoolClient } from 'pg';
import { env } from './env';

/**
 * Pool de conexiones compartido para toda la aplicación.
 * pg maneja automáticamente la apertura, reutilización y cierre de conexiones.
 * No se debe crear un Pool por request; este pool se instancia una sola vez al arrancar.
 */
// Si DATABASE_URL está definida, usa la cadena de conexión completa (Neon, Render).
// Caso contrario, arma el pool con variables individuales (dev local).
export const pool = new Pool(
  env.db.url
    ? {
        connectionString: env.db.url,
        ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
        max: env.db.poolMax,
        idleTimeoutMillis: env.db.idleTimeout,
        connectionTimeoutMillis: env.db.connectionTimeout,
      }
    : {
        host: env.db.host,
        port: env.db.port,
        database: env.db.name,
        user: env.db.user,
        password: env.db.password,
        ssl: env.db.ssl ? { rejectUnauthorized: false } : undefined,
        max: env.db.poolMax,                          // Máximo de conexiones simultáneas
        idleTimeoutMillis: env.db.idleTimeout,        // Tiempo antes de cerrar una conexión inactiva
        connectionTimeoutMillis: env.db.connectionTimeout, // Tiempo máximo de espera para obtener una conexión
      }
);

// Si una conexión del pool falla inesperadamente, se registra el error y se termina el proceso
pool.on('error', (err) => {
  console.error('Unexpected error on idle PostgreSQL client', err);
  process.exit(1);
});

// Verifica que la conexión a la BD sea exitosa al iniciar la aplicación
export async function testConnection(): Promise<void> {
  const client = await pool.connect();
  client.release();
  console.log('PostgreSQL connected successfully');
}

/**
 * Ejecuta una función dentro de una transacción de base de datos.
 * Si la función lanza un error, hace ROLLBACK automáticamente.
 * Si termina sin error, hace COMMIT.
 * La conexión siempre se devuelve al pool en el bloque finally.
 *
 * Uso:
 *   const result = await withTransaction(async (client) => {
 *     await client.query(...);
 *     await client.query(...);
 *     return resultado;
 *   });
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
