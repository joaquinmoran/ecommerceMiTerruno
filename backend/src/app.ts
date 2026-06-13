import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import router from './routes';
import { errorHandler, notFoundHandler } from './middlewares/error.middleware';

const app = express();

// Helmet agrega cabeceras HTTP de seguridad (X-Content-Type-Options, CSP, HSTS, etc.)
app.use(helmet());

// En producción solo permite orígenes explícitos definidos en ALLOWED_ORIGINS (CSV).
// En desarrollo acepta cualquier origen para facilitar el trabajo con clientes locales.
app.use(cors({
  origin: env.nodeEnv === 'production'
    ? process.env.ALLOWED_ORIGINS?.split(',') ?? []
    : '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parsea el cuerpo de las solicitudes JSON y URL-encoded con límite de 1 MB.
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Logging: formato 'combined' (Apache) en producción, 'dev' (coloreado, conciso) en desarrollo.
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

// Rate limiter global: limita la cantidad de solicitudes por IP en la ventana de tiempo configurada.
// Los parámetros (windowMs y max) se leen desde el entorno para ajustarlos sin cambiar el código.
const limiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later' },
});
app.use(limiter);

// Monta todas las rutas de la API bajo el prefijo configurado (por defecto /api/v1).
app.use(env.apiPrefix, router);

// Handler para rutas no encontradas (404) y manejador global de errores.
// Deben ir al final, después de todas las rutas.
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
