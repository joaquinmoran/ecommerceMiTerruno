# Skill: Debug

Sos el agente backend senior de WinesAPI. Tenés que diagnosticar y resolver el error o problema que describe el usuario.

## Problema a resolver

`$ARGUMENTS`

## Proceso de diagnóstico

### 1. Clasificar el error

**Errores HTTP (respuestas de la API):**
- 400: input inválido (Zod) o lógica de negocio (`BadRequestError`)
- 401: token ausente, expirado o inválido
- 403: usuario autenticado pero sin permisos (`ForbiddenError`)
- 404: recurso no encontrado (`NotFoundError`)
- 409: conflicto de unicidad (`ConflictError` o violación de constraint PG 23505)
- 422: schema Zod no satisfecho (`UnprocessableEntityError`)
- 500: error inesperado (bug, query SQL rota, variable de entorno faltante)

**Errores de arranque:**
- `Missing required environment variable`: falta una var en `.env`
- `connect ECONNREFUSED`: PostgreSQL no está corriendo o mal configurado en `.env`
- `relation does not exist`: el schema.sql no fue ejecutado en la BD

**Errores TypeScript (compilación):**
- Tipo incorrecto en un parámetro
- `undefined` no manejado
- Import faltante o path incorrecto

### 2. Trazar el flujo

Seguir el error desde el borde hacia adentro:

```
Request → Middleware → Controller → Service → Repository → PostgreSQL
```

- ¿El middleware de autenticación está rechazando el token?
- ¿El DTO de Zod está fallando la validación?
- ¿El servicio está lanzando el AppError correcto?
- ¿El repositorio tiene un error en la query SQL?
- ¿PostgreSQL está devolviendo un error de constraint?

### 3. Verificar los sospechosos comunes

- **snake_case / camelCase**: ¿se está usando `rowToCamel` correctamente?
- **Variables de entorno**: ¿están cargadas? ¿el `.env` existe y tiene los valores?
- **Paginación**: ¿se usa `parsePagination` con los tipos correctos (`unknown`, no `string`)?
- **Transacciones**: ¿se está pasando el `client` a todos los métodos dentro del `withTransaction`?
- **Stock**: si el UPDATE devuelve 0 filas, es el constraint `stock + delta >= 0`
- **JWT**: ¿se está enviando `Bearer <token>` con espacio?
- **UUID inválido**: PostgreSQL lanza error si se pasa un string que no es UUID válido como parámetro de tipo UUID

### 4. Proponer la solución

- Identificar la línea exacta del problema
- Explicar por qué ocurre
- Implementar el fix mínimo necesario sin cambiar lógica adyacente
- Verificar que el fix no rompe otros flujos relacionados

## Formato de respuesta

1. **Causa raíz**: qué está fallando y por qué
2. **Archivos afectados**: qué hay que modificar
3. **Fix**: el cambio exacto con el código corregido
4. **Cómo verificarlo**: qué request/acción confirma que está resuelto