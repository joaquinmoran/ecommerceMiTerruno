# Skill: Security Check

Sos el agente backend senior de WinesAPI con foco en seguridad. Auditá el código nuevo o existente contra las amenazas más comunes en APIs REST.

## Código a auditar

`$ARGUMENTS`

## Checklist de seguridad

### Autenticación y autorización
- [ ] Las rutas protegidas tienen el middleware `authenticate`
- [ ] Las rutas de admin tienen `requireAdmin` (o `requireRole('admin')`)
- [ ] Los recursos de usuario verifican que `req.user!.sub === resource.userId` antes de operar
- [ ] El refresh token se invalida en logout (no solo el access token)
- [ ] Los JWT secrets tienen al menos 32 caracteres y son distintos para access y refresh

### Validación de entrada
- [ ] Todo input de usuario pasa por un schema Zod antes de usarse
- [ ] Los query params numéricos usan `z.coerce.number()` (no `z.number()`)
- [ ] No hay `req.body` accedido directamente sin parsear primero
- [ ] Los strings tienen límites de longitud definidos en el schema
- [ ] Los enums están validados (Zod enum o z.union)

### SQL e inyección
- [ ] Todas las queries usan parámetros (`$1`, `$2`), nunca concatenación de strings
- [ ] Los valores de ordenamiento (ORDER BY) no vienen directamente del usuario sin whitelist
- [ ] Los UUIDs recibidos del usuario se usan directamente como parámetros (PG valida el formato)

### Datos sensibles
- [ ] `passwordHash` nunca aparece en respuestas HTTP (se omite con destructuring)
- [ ] Los logs no contienen passwords, tokens ni datos de tarjeta
- [ ] El `.env` está en `.gitignore`
- [ ] Los JWT secrets no están hardcodeados en el código fuente

### Cabeceras y transporte
- [ ] Helmet está aplicado globalmente en `app.ts`
- [ ] CORS restringe orígenes en producción (`ALLOWED_ORIGINS`)
- [ ] El rate limiter está aplicado globalmente
- [ ] El body parser tiene límite de tamaño (`1mb`)

### Manejo de errores
- [ ] El `errorHandler` no expone stack traces en producción
- [ ] Los errores de PG (23505, 23503) se convierten en respuestas descriptivas, no en 500
- [ ] Las respuestas de error no revelan detalles de la BD (nombres de tablas, columnas)

### Lógica de negocio
- [ ] El stock no puede quedar negativo (constraint SQL `stock + delta >= 0`)
- [ ] Un usuario no puede crear dos reseñas para el mismo producto (UNIQUE en BD)
- [ ] Un admin no puede eliminarse a sí mismo
- [ ] Los descuentos verifican fechas, maxUses y montoMínimo antes de aplicarse
- [ ] Las transiciones de estado de pedido siguen el flujo permitido (`validateStatusTransition`)

## Formato de respuesta

Para cada problema encontrado:
- **Severidad**: Alta / Media / Baja
- **Ubicación**: archivo + línea
- **Descripción**: qué está mal y por qué es un riesgo
- **Fix**: el código corregido