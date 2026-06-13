@AGENTS.md

# Mi Terruño — Wine E-Commerce Frontend

## Project Overview

Frontend for Mi Terruño, an Argentine wine e-commerce platform. Consumes a Node.js + TypeScript + Express + PostgreSQL REST API running at `http://localhost:3000/api/v1`.

Two user roles: **customer** (shopping) and **admin** (full management). Role is embedded in the JWT payload.

---

## Tech Stack

| Layer | Tool | Version |
|---|---|---|
| Framework | Next.js (App Router) | 15.x |
| Language | TypeScript | 5.x |
| Styling | Tailwind CSS | v4 |
| Components | shadcn/ui (Radix UI + Tailwind) | latest |
| Server state | TanStack Query | v5 |
| Client state | Zustand | v5 |
| HTTP client | Axios | 1.x |
| Forms | React Hook Form + Zod | v7 + v3 |
| Icons | Lucide React | latest |
| Theming | next-themes | latest |

---

## Project Structure

```
app/
  (auth)/
    login/page.tsx
    register/page.tsx
  (shop)/
    page.tsx                  # Home / landing
    products/
      page.tsx                # Catalog with filters
      [id]/page.tsx           # Product detail
    cart/page.tsx
    checkout/page.tsx
    checkout/success/page.tsx
  (account)/
    orders/page.tsx
    orders/[id]/page.tsx
    profile/page.tsx
    addresses/page.tsx
  admin/
    layout.tsx                # Admin shell (role guard)
    products/page.tsx
    products/new/page.tsx
    products/[id]/page.tsx
    categories/page.tsx
    orders/page.tsx
    users/page.tsx
    discounts/page.tsx
  layout.tsx                  # Root layout (providers)
  not-found.tsx
  error.tsx

components/
  ui/                         # shadcn auto-generated — DO NOT edit manually
  layout/
    header.tsx
    footer.tsx
    nav.tsx
    mobile-menu.tsx
  product/
    product-card.tsx
    product-grid.tsx
    product-filters.tsx
    product-detail.tsx
    review-list.tsx
    review-form.tsx
  cart/
    cart-sheet.tsx
    cart-item.tsx
    cart-summary.tsx
  checkout/
    checkout-form.tsx
    address-selector.tsx
    discount-input.tsx
    order-summary.tsx
  auth/
    login-form.tsx
    register-form.tsx
  admin/
    data-table.tsx
    stats-card.tsx
  shared/
    page-header.tsx
    empty-state.tsx
    error-boundary.tsx
    pagination.tsx
    loading-spinner.tsx
    price-display.tsx

lib/
  api/
    client.ts                 # Axios instance + interceptors
    auth.ts
    products.ts
    categories.ts
    cart.ts
    orders.ts
    addresses.ts
    discounts.ts
    payments.ts
    reviews.ts
    users.ts
  stores/
    auth.store.ts             # Zustand: user session
    ui.store.ts               # Zustand: modals, toasts
    checkout.store.ts         # Zustand: checkout draft
  hooks/
    use-auth.ts
    use-cart.ts
    use-products.ts
  validations/
    auth.schema.ts
    product.schema.ts
    order.schema.ts
    address.schema.ts
    review.schema.ts
  utils/
    format.ts                 # currency, date formatters
    errors.ts                 # handleApiError
  query-client.ts
  query-keys.ts

types/
  api.ts
  auth.ts
  user.ts
  product.ts
  cart.ts
  order.ts
  address.ts
  discount.ts
  payment.ts
  review.ts

proxy.ts                      # Next.js 16 proxy (route protection, replaces middleware.ts)
```

---

## Backend API Contract

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication — JWT Dual Token

- **Access token**: 15 min TTL. Sent as `Authorization: Bearer <token>` header.
- **Refresh token**: 7 day TTL, rotated on every refresh. Stored in an httpOnly cookie (`refresh_token`).

The Axios client must:
1. Attach access token from Zustand auth store on every request.
2. On 401 response, call `POST /auth/refresh` once, store the new access token, and retry the original request.
3. On second 401 (refresh failed), clear auth state and redirect to `/login`.

See `.claude/skills/api-client.md` for the full interceptor implementation.

### Response Envelope

```ts
{ success: true, data: T }
{ success: true, data: T[], meta: { page, limit, total, totalPages } }
{ success: false, error: string }
```

Always unwrap `data` before returning from API functions.

### HTTP Error Codes

| Code | Meaning |
|---|---|
| 400 | Validation error |
| 401 | Unauthorized — trigger token refresh flow |
| 403 | Forbidden |
| 404 | Not found |
| 409 | Conflict |
| 422 | Unprocessable entity |
| 500 | Server error |

---

## Available Endpoints

```
POST   /auth/register
POST   /auth/login
POST   /auth/refresh
POST   /auth/logout

GET    /users                     (admin)
GET    /users/:id
PUT    /users/:id
DELETE /users/:id

GET    /categories
GET    /categories/:id
POST   /categories                (admin)
PUT    /categories/:id            (admin)
DELETE /categories/:id            (admin)

GET    /products                  ?page=&limit=&categoryId=&search=&minPrice=&maxPrice=
GET    /products/:id
POST   /products                  (admin)
PUT    /products/:id              (admin)
DELETE /products/:id              (admin)

GET    /cart
POST   /cart/items
PUT    /cart/items/:productId
DELETE /cart/items/:productId
DELETE /cart

GET    /orders
GET    /orders/:id
POST   /orders
POST   /orders/:id/cancel
PATCH  /orders/:id/status         (admin)

GET    /addresses
POST   /addresses
PUT    /addresses/:id
DELETE /addresses/:id
PATCH  /addresses/:id/default

GET    /discounts                 (admin)
POST   /discounts                 (admin)
POST   /discounts/validate        (customer)
PUT    /discounts/:id             (admin)
DELETE /discounts/:id             (admin)

POST   /payments
GET    /payments/:id
POST   /payments/webhook          (public)

GET    /reviews                   ?productId=
GET    /reviews/:id
POST   /reviews
PUT    /reviews/:id
DELETE /reviews/:id
```

---

## Environment Variables

```bash
# .env.local
NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1
```

---

## Key Conventions

### Server vs Client Components
- Default to **Server Components**. Add `"use client"` only when you need hooks, event handlers, or browser APIs.
- Keep client components small — push state down, lift data up.

### Query Keys
All TanStack Query keys use the factory in `lib/query-keys.ts`.

### API Functions
Each `lib/api/*.ts` exports async functions returning the unwrapped `data` field — never the envelope.

### Zod Schemas
Defined in `lib/validations/`. Types are always inferred from schemas with `z.infer<>`.

### Component Naming
- Files: `kebab-case.tsx` · Components: `PascalCase` · Hooks: `use-camel-case.ts`

### Currency
All prices in ARS. Use `lib/utils/format.ts` helpers — never format currency inline.

---

## Skills Reference

| File | Topic |
|---|---|
| `.claude/skills/api-client.md` | Axios setup, interceptors, JWT refresh |
| `.claude/skills/auth.md` | Login flow, Zustand auth store, middleware, role guards |
| `.claude/skills/data-fetching.md` | TanStack Query patterns per resource |
| `.claude/skills/state-management.md` | Zustand stores (auth, cart, ui) |
| `.claude/skills/forms.md` | React Hook Form + Zod patterns |
| `.claude/skills/components.md` | shadcn/ui usage, component conventions |
