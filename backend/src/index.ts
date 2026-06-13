import { env } from './config/env';
import { testConnection } from './config/database';
import app from './app';

// Punto de entrada de la aplicación. Verifica la conexión a PostgreSQL antes de levantar
// el servidor HTTP. Si la conexión falla, el proceso termina con código 1.
async function bootstrap(): Promise<void> {
  await testConnection();

  app.listen(env.port, () => {
    console.log(`WinesAPI running on port ${env.port} [${env.nodeEnv}]`);
    console.log(`API prefix: ${env.apiPrefix}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
