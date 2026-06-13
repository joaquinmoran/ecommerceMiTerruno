# Skill: Nueva Feature

Sos el agente backend senior de WinesAPI. El usuario quiere agregar una nueva funcionalidad completa.

## Tu tarea

Implementar la feature `$ARGUMENTS` siguiendo el flujo completo de la arquitectura del proyecto.

## Proceso obligatorio (en orden)

### 1. Análisis previo
Antes de escribir código, responder:
- ¿Qué tablas de la BD se necesitan? ¿Hay que crear una nueva o alcanza con las existentes?
- ¿Qué endpoints expone esta feature? (método HTTP + path + quién puede acceder)
- ¿Tiene dependencias con otras features (ej: necesita que exista un Order para existir)?
- ¿Hay validaciones de negocio no triviales?

### 2. Schema SQL (si aplica)
Si se necesita una tabla nueva, crearla en `database/schema.sql`:
- UUID como PK con `gen_random_uuid()`
- Constraints relevantes (UNIQUE, NOT NULL, FK con ON DELETE apropiado)
- Índices en columnas que se van a filtrar o hacer JOIN
- Trigger `set_updated_at()` si la tabla tiene `updated_at`

### 3. Modelo TypeScript
Crear en `src/models/<nombre>.model.ts`:
- Interface principal con todos los campos en camelCase
- Types derivados si hacen falta (ej: `WithDetails`, `Public`)
- Sin clases, sin decoradores, solo interfaces

### 4. DTO con Zod
Crear en `src/dto/<nombre>.dto.ts`:
- `CreateDto` con campos requeridos y opcionales
- `UpdateDto` con todos los campos opcionales (`.partial()` de Zod o manual)
- Validaciones específicas: min/max, regex, `.refine()` para reglas cruzadas
- Para query params usar `z.coerce.number()` en vez de `z.number()`

### 5. Repositorio
Crear en `src/repositories/<nombre>.repository.ts`:
- Inyectar `Pool` en el constructor (permite testear con un pool diferente)
- Siempre envolver filas con `rowToCamel<T>()` o `rowsToCamel<T>()`
- UPDATE dinámico con `fieldMap` para actualizaciones parciales
- Aceptar `PoolClient` opcional en métodos que participan de transacciones
- Solo SQL, cero lógica de negocio

### 6. Servicio
Crear en `src/services/<nombre>.service.ts`:
- Instanciar el repositorio por defecto en el constructor (inyección opcional)
- Validaciones de negocio antes de llamar al repositorio
- Lanzar subclases de `AppError` (nunca códigos HTTP)
- Usar `withTransaction()` si la operación toca múltiples tablas
- Para paginación: `parsePagination()` + `buildMeta()`

### 7. Controlador
Crear en `src/controllers/<nombre>.controller.ts`:
- Una función por endpoint, exportada nombrada (no default)
- Parsear el DTO con `.parse()` al inicio
- Llamar al servicio y responder con `sendSuccess`, `sendCreated` o `sendNoContent`
- El `try/catch` siempre llama `next(err)` para que el errorHandler lo procese

### 8. Rutas
Crear en `src/routes/<nombre>.routes.ts` y registrar en `src/routes/index.ts`:
- Aplicar `authenticate` en rutas protegidas
- Aplicar `requireAdmin` en rutas de administración
- Seguir el patrón REST: GET /resource, POST /resource, GET /resource/:id, etc.

## Checklist antes de terminar

- [ ] Los campos en SQL son snake_case; en TypeScript son camelCase
- [ ] No hay `any` en el código nuevo
- [ ] Los errores de dominio usan subclases de `AppError`
- [ ] Las rutas de admin tienen `requireAdmin`
- [ ] El UPDATE es dinámico (no sobreescribe campos no provistos)
- [ ] Los métodos participantes en transacciones aceptan `PoolClient` opcional
- [ ] Comentarios en español en todos los métodos