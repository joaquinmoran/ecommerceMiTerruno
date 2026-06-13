# WinesAPI — Contexto del proyecto

Ver [AGENT.md](./AGENT.md) para la documentación completa del agente.

## Reglas esenciales

- Arquitectura: **Controller → Service → Repository → PostgreSQL**
- Siempre usar `rowToCamel` / `rowsToCamel` al leer filas de la base de datos
- Siempre validar input con Zod en el controlador, nunca más adentro
- Lanzar subclases de `AppError` desde los servicios, nunca códigos HTTP
- Usar `withTransaction()` para operaciones que tocan múltiples tablas
- Responder siempre con `sendSuccess`, `sendCreated` o `sendNoContent`
- Comentarios en español explicando el *por qué*, nunca el *qué*
- Sin `any`, sin `process.env` directo (usar `src/config/env.ts`)
- SQL parametrizado siempre (`$1`, `$2`), nunca interpolación de strings

## Stack rápido

Node.js + TypeScript · Express · PostgreSQL (pg, sin ORM) · Zod · JWT · bcryptjs · Helmet

## Skills disponibles

`/nueva-feature` · `/nuevo-endpoint` · `/debug` · `/security-check` · `/review` · `/sql`