# Mi Terruño — E-commerce

Distribuidora de vinos Mi Terruño en Río Cuarto. Monorepo con dos proyectos:

```
backend/    Node.js + TypeScript + Express + PostgreSQL  (carpeta original: WinesAPI)
frontend/   Next.js 16 + TypeScript + Tailwind + shadcn/ui  (carpeta original: WinesAPP)
```

---

## Desarrollo local

### Base de datos

```bash
createdb winesdb
psql -d winesdb -f backend/database/schema.sql
psql -d winesdb -f backend/database/seed.sql
```

Credenciales del admin del seed: `admin@winesapi.com` / `Admin123!`.

### Backend

```bash
cd backend
cp .env.example .env   # completá los valores
npm install
npm run dev            # corre en http://localhost:3000
```

### Frontend

```bash
cd frontend
npm install
npm run dev            # corre en http://localhost:3001 (o el que asigne Next)
```

En dev, Next proxea `/api/v1/*` al backend en `localhost:3000` — no hace falta setear
`NEXT_PUBLIC_API_URL` si trabajás contra el backend local.

---

## Producción

- **Base de datos**: [Neon](https://neon.tech)
- **Backend**: [Render](https://render.com) — blueprint en `backend/render.yaml`
- **Frontend**: [Vercel](https://vercel.com) — root directory `frontend/`

Variables de entorno mínimas:

| Servicio | Variable | Valor |
|---|---|---|
| Render (backend) | `DATABASE_URL` | connection string de Neon (pooled) |
| Render (backend) | `DB_SSL` | `true` |
| Render (backend) | `JWT_ACCESS_SECRET` | generado por Render |
| Render (backend) | `JWT_REFRESH_SECRET` | generado por Render |
| Render (backend) | `ALLOWED_ORIGINS` | dominio del frontend en Vercel |
| Vercel (frontend) | `NEXT_PUBLIC_API_URL` | `https://<servicio>.onrender.com/api/v1` |

---

## Stack

- **Frontend**: Next.js 16 (App Router) · TypeScript 5 · Tailwind v4 · shadcn/ui · TanStack Query v5 · Zustand v5 · Axios · React Hook Form + Zod · Lucide
- **Backend**: Node.js · TypeScript · Express · PostgreSQL (pg) · Zod · JWT · bcryptjs

## Funcionalidades

- Catálogo público con filtros (categoría, precio, búsqueda)
- Detalle de producto con galería de imágenes y reseñas (rating + comentario)
- Carrito persistente por usuario (sheet + página completa)
- Checkout con direcciones, cupones de descuento y métodos de pago
- Métodos de pago: tarjeta de débito (simulado), transferencia bancaria, a coordinar con el vendedor
- Cuenta: pedidos, perfil, libreta de direcciones
- Panel admin: productos (CRUD + imágenes), categorías, pedidos (transición de estado), usuarios, cupones
- Auth con JWT dual token (access 15 min + refresh 7 d con rotación)
