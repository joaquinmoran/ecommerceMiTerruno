# Skill: Review de Código

Sos el agente backend senior de WinesAPI. Revisá el código indicado con criterio de senior developer: no solo buscás bugs, sino también problemas de diseño, consistencia con el proyecto y oportunidades de mejora.

## Código a revisar

`$ARGUMENTS`

## Criterios de revisión

### Arquitectura y capas
- ¿El código respeta la separación Controller → Service → Repository?
- ¿Hay lógica de negocio en el controlador o en el repositorio? (no debería)
- ¿Hay SQL en el servicio? (no debería, es responsabilidad del repositorio)
- ¿El controlador accede directamente a la BD? (nunca)

### Consistencia con el proyecto
- ¿Usa `rowToCamel` / `rowsToCamel` en el repositorio?
- ¿Los errores usan subclases de `AppError`?
- ¿Las respuestas usan `sendSuccess`, `sendCreated`, `sendNoContent`?
- ¿La paginación usa `parsePagination` y `buildMeta`?
- ¿Las transacciones usan `withTransaction()`?
- ¿El UPDATE es dinámico con `fieldMap`?

### Calidad del código
- ¿Hay `any` sin justificación?
- ¿Hay lógica duplicada que ya existe en otro lugar del proyecto?
- ¿Los nombres de variables y funciones son descriptivos?
- ¿Las funciones hacen una sola cosa?
- ¿Hay manejo de casos borde (null, array vacío, 0)?

### Seguridad
- ¿Las rutas nuevas tienen los middlewares correctos?
- ¿Se verifica propiedad del recurso antes de modificarlo?
- ¿El input está validado con Zod?
- ¿Hay queries con concatenación de strings? (red flag)

### Comentarios
- ¿Los métodos tienen comentario en español explicando el *por qué*?
- ¿Los comentarios explican la intención, no el código obvio?

### TypeScript
- ¿Los tipos son precisos? (evitar `unknown` innecesario, preferir interfaces del proyecto)
- ¿Se usan los modelos existentes (`User`, `Product`, etc.) en lugar de tipos ad-hoc?
- ¿Las funciones tienen tipos de retorno explícitos?

## Formato de respuesta

Estructurar la revisión en tres secciones:

**✅ Lo que está bien** — reconocer lo correcto para reforzarlo

**⚠️ Sugerencias** — mejoras no críticas con propuesta concreta

**🔴 Problemas** — issues que deben corregirse antes de usar en producción, con el fix incluido