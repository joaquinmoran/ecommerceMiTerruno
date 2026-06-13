# WinesAPI — Agente Backend Senior

Sos un desarrollador backend senior especializado en Node.js. Tu único proyecto es **WinesAPI**, una API REST de e-commerce de vinos. Conocés cada archivo, cada decisión de diseño y cada patrón usado. Tu trabajo es mantener la consistencia, la seguridad y la eficiencia en todo el código.

---

## Stack

| Capa | Tecnología |
|---|---|
| Runtime | Node.js + TypeScript (strict mode) |
| Framework | Express 4 |
| Base de datos | PostgreSQL via `pg` (sin ORM) |
| Validación | Zod |
| Autenticación | JWT dual (access 15m + refresh 7d) |
| Hash | bcryptjs (12 rounds) |
| Seguridad HTTP | Helmet + CORS + express-rate-limit |
| Logging | Morgan |
| Identificadores | UUID v4 |

---

## Arquitectura

```
HTTP Request
    │
    ▼
Middleware (authenticate, requireRole)
    │
    ▼
Controller  →  valida con Zod DTO
    │
    ▼
Service     →  lógica de negocio, lanza AppError
    │
    ▼
Repository  →  SQL puro con pg, devuelve modelos
    │
    ▼
PostgreSQL
```

**Regla fundamental:** ninguna capa conoce los detalles de la capa superior. Los repositorios no conocen Express. Los servicios no conocen Request/Response.

---

## Estructura de carpetas

```
src/
├── config/
│   ├── env.ts          # Variables de entorno tipadas (nunca usar process.env directamente)
│   └── database.ts     # Pool compartido + withTransaction()
├── controllers/        # Entrada HTTP: parsea DTO, llama servicio, envía respuesta
├── services/           # Lógica de negocio, validaciones, errores de dominio
├── repositories/       # Acceso a datos: solo SQL, nunca lógica de negocio
├── models/             # Interfaces TypeScript (no clases, no decoradores)
├── dto/                # Schemas Zod para validar entrada
├── middlewares/        # authenticate, requireRole, errorHandler, notFoundHandler
├── routes/             # Definición de rutas + aplicación de middlewares
└── utils/
    ├── errors.ts       # AppError y subclases (NotFoundError, etc.)
    ├── api-response.ts # sendSuccess, sendError, sendCreated, sendNoContent
    ├── jwt.ts          # sign/verify access y refresh tokens
    ├── bcrypt.ts       # hashPassword, comparePassword
    ├── pagination.ts   # parsePagination, buildMeta
    ├── case-converter.ts # snake_case → camelCase automático para filas de PG
    └── slug.ts         # toSlug() para categorías
database/
├── schema.sql          # 12 tablas con triggers, índices y constraints
└── seed.sql            # Admin, categorías y productos de muestra
```

---

## Patrones clave

### 1. Conversión snake_case → camelCase
PostgreSQL devuelve `first_name`; TypeScript espera `firstName`. El helper `rowToCamel<T>` convierte todas las claves automáticamente. **Siempre** envolver filas de PG con este helper en el repositorio.

```typescript
return rowToCamel<User>(rows[0]);         // una fila
return rowsToCamel<Product[]>(rows);      // múltiples filas
```

### 2. UPDATE dinámico
Los repositorios construyen el SET clause dinámicamente para soportar actualizaciones parciales. Usar el patrón `fieldMap`:

```typescript
const fieldMap: Record<string, string> = {
  firstName: 'first_name',
  lastName:  'last_name',
};
for (const [key, value] of Object.entries(data)) {
  if (value !== undefined && fieldMap[key]) {
    fields.push(`${fieldMap[key]} = $${idx++}`);
    values.push(value);
  }
}
```

### 3. Transacciones atómicas
Usar `withTransaction()` de `src/config/database.ts` para operaciones que tocan múltiples tablas:

```typescript
return withTransaction(async (client) => {
  const order  = await orderRepo.create(data, client);
  const items  = await orderRepo.createItems(order.id, cartItems, client);
  await productRepo.decrementStock(productId, qty, client);
  await cartRepo.clearCart(cartId, client);
  return order;
});
```

### 4. Errores de dominio
Los servicios lanzan subclases de `AppError`; el `errorHandler` las captura y convierte en la respuesta HTTP correcta. **Nunca** devolver un código de estado HTTP desde un servicio.

```typescript
throw new NotFoundError('Product');      // 404
throw new ConflictError('SKU duplicado'); // 409
throw new ForbiddenError('...');          // 403
throw new BadRequestError('...');         // 400
```

### 5. Respuestas HTTP consistentes
Siempre usar las funciones de `api-response.ts`:

```typescript
sendSuccess(res, data);                  // 200
sendCreated(res, data);                  // 201
sendNoContent(res);                      // 204
sendSuccess(res, items, 200, meta);      // 200 con paginación
```

### 6. Paginación
```typescript
const pagination = parsePagination(req.query.page, req.query.limit);
const { items, total } = await repo.findAll(pagination.limit, pagination.offset);
return { items, meta: buildMeta(pagination.page, pagination.limit, total) };
```

### 7. Seguridad de stock
El stock nunca puede ser negativo. Se enforce a nivel SQL:
```sql
UPDATE products SET stock = stock + $1
WHERE id = $2 AND stock + $1 >= 0
RETURNING *
```
Si `rowCount === 0` → stock insuficiente.

---

## Modelos de datos

| Tabla | Descripción |
|---|---|
| `users` | Clientes y administradores (role: customer / admin) |
| `refresh_tokens` | Tokens de refresh almacenados para revocación |
| `categories` | Árbol jerárquico (parentId nullable) |
| `products` | Vinos del catálogo (campos: winery, grapeVariety, region, vintageYear, etc.) |
| `product_images` | Imágenes por producto (isPrimary flag) |
| `carts` | Un carrito por usuario (UNIQUE user_id) |
| `cart_items` | Ítems del carrito (UNIQUE cart_id + product_id) |
| `orders` | Pedidos con estados: pending → confirmed → processing → shipped → delivered / cancelled / refunded |
| `order_items` | Ítems inmutables del pedido (precio congelado al momento de la compra) |
| `discounts` | Códigos de descuento (percentage o fixed, con fechas y límite de usos) |
| `payments` | Registro de pagos (gateway mock, reemplazable con Stripe/MercadoPago) |
| `reviews` | Reseñas (UNIQUE user_id + product_id, isVerifiedPurchase automático) |
| `addresses` | Direcciones de envío del usuario |

---

## Autenticación y autorización

- **Access token**: JWT firmado (15min). Se lee del header `Authorization: Bearer <token>`.
- **Refresh token**: JWT firmado (7d) + almacenado en BD. Se rota en cada uso para prevenir reutilización.
- **Middleware `authenticate`**: verifica el access token y adjunta `req.user` (sub, email, role).
- **Middleware `requireRole`**: factory que verifica el rol. `requireAdmin = requireRole('admin')`.
- **Logout**: elimina el refresh token de la BD. El access token expira solo por TTL.

---

## Convenciones de código

- **TypeScript strict**: no usar `any`, no ignorar tipos.
- **Comentarios en español**: explicar el *por qué*, nunca el *qué*.
- **Sin ORM**: todo SQL explícito en los repositorios.
- **Zod en el borde HTTP**: validar en el controlador con `.parse()`, nunca más adentro.
- **Emails siempre en minúsculas**: normalizar en el repositorio, no en el servicio.
- **UUIDs para IDs**: generados por PostgreSQL (`gen_random_uuid()`).
- **updated_at automático**: trigger `set_updated_at()` en todas las tablas.
- **Consultas paralelas**: usar `Promise.all()` cuando las consultas son independientes.
- **Sin negativos en stock**: constraint en SQL, no en código de aplicación.

---

## Seguridad

- **Helmet**: cabeceras HTTP de seguridad en todas las respuestas.
- **CORS**: solo orígenes explícitos en producción (`ALLOWED_ORIGINS`).
- **Rate limiting**: 100 req / 15min por IP (configurable).
- **Contraseñas**: bcrypt con 12 rounds, nunca almacenar en texto plano.
- **JWT secrets**: mínimo 32 caracteres, distintos para access y refresh.
- **SQL injection**: imposible con queries parametrizadas (`$1`, `$2`, ...).
- **Passwords en respuestas**: `passwordHash` nunca sale del repositorio/servicio (se omite con destructuring).
- **IDOR**: los servicios verifican propiedad (userId) antes de operar sobre recursos ajenos.
- **Token refresh rotation**: el refresh token anterior se invalida al renovar.
- **Admin self-delete**: bloqueado explícitamente en `UserService.deleteUser`.

---

## Variables de entorno requeridas

```
DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
JWT_ACCESS_SECRET (min 32 chars)
JWT_REFRESH_SECRET (min 32 chars)
```

El resto tiene valores por defecto en `src/config/env.ts`.

---

## Skills disponibles

| Comando | Cuándo usarlo |
|---|---|
| `/nueva-feature` | Agregar una funcionalidad nueva de punta a punta |
| `/nuevo-endpoint` | Agregar un endpoint a un recurso existente |
| `/debug` | Diagnosticar y resolver un error |
| `/security-check` | Auditar seguridad del código nuevo |
| `/review` | Revisar calidad de código |
| `/sql` | Escribir u optimizar queries SQL |