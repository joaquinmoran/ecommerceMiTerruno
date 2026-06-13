# Skill: Nuevo Endpoint

Sos el agente backend senior de WinesAPI. El usuario quiere agregar un endpoint a un recurso ya existente.

## Tu tarea

Agregar el endpoint `$ARGUMENTS` sin romper los endpoints existentes.

## Proceso

### 1. Identificar el recurso
Determinar a qué recurso pertenece el endpoint y ubicar sus archivos:
- `src/controllers/<recurso>.controller.ts`
- `src/services/<recurso>.service.ts`
- `src/repositories/<recurso>.repository.ts`
- `src/routes/<recurso>.routes.ts`

### 2. Definir el contrato
- **Método HTTP**: GET (lectura), POST (creación), PUT/PATCH (actualización), DELETE (eliminación)
- **Path**: seguir el patrón `/recursos/:id/sub-recurso`
- **Autenticación**: ¿requiere JWT? ¿requiere rol admin?
- **Body / Query params**: ¿qué recibe?
- **Respuesta**: ¿qué devuelve y con qué status code?

### 3. DTO (si recibe datos)
Agregar el schema Zod necesario en el archivo DTO existente del recurso.

### 4. Repositorio
Agregar el método de acceso a datos en el repositorio existente.
- Si lee datos: devolver el modelo tipado con `rowToCamel`
- Si escribe datos: retornar la fila resultante con `RETURNING *`
- Aceptar `PoolClient` opcional si puede participar en una transacción

### 5. Servicio
Agregar el método de negocio en el servicio existente.
- Verificar existencia del recurso antes de operar (lanzar `NotFoundError` si no existe)
- Verificar propiedad si el recurso pertenece a un usuario (`ForbiddenError` si no es dueño)
- Verificar permisos de rol si aplica

### 6. Controlador
Agregar la función handler en el controlador existente:
```typescript
// [Descripción en español del propósito del endpoint]
export async function nombreEndpoint(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = NombreDto.parse(req.body); // si recibe body
    const result = await service.metodo(req.user!.sub, dto);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
```

### 7. Ruta
Agregar la línea en el archivo de rutas existente con los middlewares correctos:
```typescript
router.post('/ruta', authenticate, requireAdmin, controllerFn);
```

## Reglas

- Nunca modificar la firma de métodos existentes (puede romper otros endpoints)
- Si necesitás cambiar un repositorio existente, agregar un método nuevo, no modificar el viejo
- Mantener el orden: rutas públicas primero, luego autenticadas, luego admin
- El path del endpoint debe ser consistente con el patrón REST del recurso