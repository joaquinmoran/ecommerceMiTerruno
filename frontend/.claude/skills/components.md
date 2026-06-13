# Skill: Components (shadcn/ui + Conventions)

---

## shadcn Setup

After scaffolding Next.js, run:
```bash
npx shadcn@latest init
```

Add components on demand — never install the whole library upfront:
```bash
npx shadcn@latest add button input form select card badge sheet dialog toast
```

Generated files land in `components/ui/`. **Never edit them manually** — re-run the add command to update.

---

## Server vs Client Components

| Use "use client" when... | Stay as server component when... |
|---|---|
| Uses hooks (useState, useEffect, TanStack Query) | Fetches public/static data with fetch |
| Handles events (onClick, onChange) | Renders layout, typography, metadata |
| Uses browser APIs | Renders product grid (data from RSC) |
| Uses Zustand store | Is a parent that receives children |

Push `"use client"` as deep as possible. A page can be a server component whose children are client components.

---

## Component File Structure

```tsx
// components/product/product-card.tsx
import type { Product } from "@/types/product"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/lib/utils/format"
import Image from "next/image"
import Link from "next/link"

interface ProductCardProps {
  product: Product
  onAddToCart?: (id: number) => void
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  return (
    <Card className="overflow-hidden transition-shadow hover:shadow-md">
      <Link href={`/products/${product.id}`}>
        <div className="relative aspect-square bg-muted">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
              Sin imagen
            </div>
          )}
        </div>
      </Link>
      <CardContent className="p-4">
        <Badge variant="secondary" className="mb-2 text-xs">
          {product.category?.name}
        </Badge>
        <h3 className="font-semibold leading-tight">
          <Link href={`/products/${product.id}`} className="hover:underline">
            {product.name}
          </Link>
        </h3>
        <p className="mt-1 text-lg font-bold">{formatCurrency(product.price)}</p>
      </CardContent>
      {onAddToCart && (
        <CardFooter className="p-4 pt-0">
          <Button
            size="sm"
            className="w-full"
            disabled={product.stock === 0}
            onClick={() => onAddToCart(product.id)}
          >
            {product.stock === 0 ? "Sin stock" : "Agregar al carrito"}
          </Button>
        </CardFooter>
      )}
    </Card>
  )
}
```

---

## Shared Components

### `components/shared/loading-spinner.tsx`
```tsx
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

export function LoadingSpinner({ className }: { className?: string }) {
  return <Loader2 className={cn("animate-spin text-muted-foreground", className)} />
}
```

### `components/shared/empty-state.tsx`
```tsx
import { PackageOpen } from "lucide-react"

interface EmptyStateProps {
  message?: string
  action?: React.ReactNode
}

export function EmptyState({ message = "No hay resultados.", action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center text-muted-foreground">
      <PackageOpen className="h-10 w-10" />
      <p>{message}</p>
      {action}
    </div>
  )
}
```

### `components/shared/pagination.tsx`
```tsx
"use client"
import { Button } from "@/components/ui/button"
import type { PaginatedResponse } from "@/types/api"

interface PaginationProps {
  meta: PaginatedResponse<unknown>["meta"]
  page: number
  onPageChange: (page: number) => void
}

export function Pagination({ meta, page, onPageChange }: PaginationProps) {
  return (
    <div className="flex items-center justify-between py-4">
      <p className="text-sm text-muted-foreground">
        Mostrando {Math.min((page - 1) * meta.limit + 1, meta.total)}–
        {Math.min(page * meta.limit, meta.total)} de {meta.total}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= meta.totalPages}
        >
          Siguiente
        </Button>
      </div>
    </div>
  )
}
```

### `components/shared/price-display.tsx`
```tsx
import { formatCurrency } from "@/lib/utils/format"
import { cn } from "@/lib/utils"

interface PriceDisplayProps {
  amount: number
  className?: string
  size?: "sm" | "md" | "lg"
}

const sizes = { sm: "text-sm", md: "text-base", lg: "text-2xl font-bold" }

export function PriceDisplay({ amount, className, size = "md" }: PriceDisplayProps) {
  return (
    <span className={cn(sizes[size], className)}>
      {formatCurrency(amount)}
    </span>
  )
}
```

---

## Cart Sheet

Use shadcn's `Sheet` so the cart slides in without a page navigation:

```tsx
// components/cart/cart-sheet.tsx
"use client"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useUIStore } from "@/lib/stores/ui.store"
import { useCart } from "@/lib/hooks/use-cart"
import { CartItem } from "./cart-item"
import { CartSummary } from "./cart-summary"

export function CartSheet() {
  const { isCartOpen, closeCart } = useUIStore()
  const { data: cart, isPending } = useCart()

  return (
    <Sheet open={isCartOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent className="flex w-full flex-col sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Carrito</SheetTitle>
        </SheetHeader>
        {isPending ? (
          <div className="flex flex-1 items-center justify-center">
            <LoadingSpinner />
          </div>
        ) : !cart?.items?.length ? (
          <EmptyState message="Tu carrito está vacío." />
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-3 py-4">
              {cart.items.map((item) => <CartItem key={item.productId} item={item} />)}
            </div>
            <CartSummary cart={cart} />
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
```

---

## Admin Data Table

Use TanStack Table + shadcn Table primitives. Do not build tables from scratch:

```bash
npx shadcn@latest add table
npm i @tanstack/react-table
```

The admin data table is a reusable component in `components/admin/data-table.tsx` that accepts `columns` and `data` as props.

---

## Toast Notifications

Use `sonner` (ships with shadcn):
```bash
npx shadcn@latest add sonner
```

Add `<Toaster />` to the root layout. Then anywhere:
```ts
import { toast } from "sonner"
toast.success("Producto guardado")
toast.error("Algo salió mal")
```

---

## Utility: `lib/utils/format.ts`

```ts
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    minimumFractionDigits: 0,
  }).format(amount)
}

export function formatDate(date: string | Date): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(date))
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
}
```
