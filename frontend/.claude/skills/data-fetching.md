# Skill: Data Fetching with TanStack Query

Covers provider setup, query key conventions, and ready-to-use query/mutation hooks for every API resource.

---

## Provider Setup: `app/layout.tsx`

```tsx
import { QueryClientProvider } from "@tanstack/react-query"
import { queryClient } from "@/lib/query-client"

// lib/query-client.ts
import { QueryClient } from "@tanstack/react-query"
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,   // 2 min — fresh enough for product catalog
      retry: 1,
    },
  },
})
```

Wrap the root layout:

```tsx
// app/layout.tsx
"use client"
import { QueryClientProvider } from "@tanstack/react-query"
import { queryClient } from "@/lib/query-client"

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      </body>
    </html>
  )
}
```

---

## Query Key Factory

Centralise query keys to avoid typos and make invalidation surgical:

```ts
// lib/query-keys.ts
export const QK = {
  products: {
    all:     () => ["products"] as const,
    list:    (params?: object) => ["products", "list", params] as const,
    detail:  (id: number) => ["products", id] as const,
  },
  categories: {
    all:     () => ["categories"] as const,
    detail:  (id: number) => ["categories", id] as const,
  },
  cart:     () => ["cart"] as const,
  orders: {
    all:     () => ["orders"] as const,
    detail:  (id: number) => ["orders", id] as const,
  },
  addresses: () => ["addresses"] as const,
  reviews: {
    byProduct: (productId: number) => ["reviews", { productId }] as const,
    detail:    (id: number) => ["reviews", id] as const,
  },
  discounts:  () => ["discounts"] as const,
  users: {
    all:    () => ["users"] as const,
    detail: (id: number) => ["users", id] as const,
  },
}
```

---

## Products

```ts
// lib/hooks/use-products.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { productsApi, type ProductsParams } from "@/lib/api/products"
import { QK } from "@/lib/query-keys"

export function useProducts(params?: ProductsParams) {
  return useQuery({
    queryKey: QK.products.list(params),
    queryFn: () => productsApi.list(params),
  })
}

export function useProduct(id: number) {
  return useQuery({
    queryKey: QK.products.detail(id),
    queryFn: () => productsApi.get(id),
    enabled: !!id,
  })
}

export function useCreateProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: productsApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.products.all() }),
  })
}

export function useUpdateProduct(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: UpdateProductInput) => productsApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.products.detail(id) })
      qc.invalidateQueries({ queryKey: QK.products.all() })
    },
  })
}

export function useDeleteProduct() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: productsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.products.all() }),
  })
}
```

---

## Cart

The cart is always fetched from the server (source of truth). Local optimistic state is handled by Zustand's `ui.store` for the sheet open/close only.

```ts
// lib/hooks/use-cart.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { cartApi } from "@/lib/api/cart"
import { QK } from "@/lib/query-keys"

export function useCart() {
  return useQuery({
    queryKey: QK.cart(),
    queryFn: cartApi.get,
  })
}

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cartApi.addItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useUpdateCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, quantity }: { productId: number; quantity: number }) =>
      cartApi.updateItem(productId, { quantity }),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useRemoveCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cartApi.removeItem,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useClearCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cartApi.clear,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}
```

---

## Orders

```ts
// lib/hooks/use-orders.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ordersApi } from "@/lib/api/orders"
import { QK } from "@/lib/query-keys"

export function useOrders() {
  return useQuery({ queryKey: QK.orders.all(), queryFn: ordersApi.list })
}

export function useOrder(id: number) {
  return useQuery({
    queryKey: QK.orders.detail(id),
    queryFn: () => ordersApi.get(id),
    enabled: !!id,
  })
}

export function useCreateOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ordersApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.orders.all() })
      qc.invalidateQueries({ queryKey: QK.cart() })
    },
  })
}

export function useCancelOrder(id: number) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => ordersApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.orders.detail(id) }),
  })
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      ordersApi.updateStatus(id, status),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: QK.orders.detail(id) })
      qc.invalidateQueries({ queryKey: QK.orders.all() })
    },
  })
}
```

---

## Addresses

```ts
// lib/hooks/use-addresses.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { addressesApi } from "@/lib/api/addresses"
import { QK } from "@/lib/query-keys"

export function useAddresses() {
  return useQuery({ queryKey: QK.addresses(), queryFn: addressesApi.list })
}

export function useCreateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addressesApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}

export function useSetDefaultAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addressesApi.setDefault,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: addressesApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}
```

---

## Reviews

```ts
// lib/hooks/use-reviews.ts
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { reviewsApi } from "@/lib/api/reviews"
import { QK } from "@/lib/query-keys"

export function useProductReviews(productId: number) {
  return useQuery({
    queryKey: QK.reviews.byProduct(productId),
    queryFn: () => reviewsApi.listByProduct(productId),
    enabled: !!productId,
  })
}

export function useCreateReview() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: reviewsApi.create,
    onSuccess: (_data, vars) =>
      qc.invalidateQueries({ queryKey: QK.reviews.byProduct(vars.productId) }),
  })
}
```

---

## Discounts (Admin + Customer validate)

```ts
import { useMutation } from "@tanstack/react-query"
import { discountsApi } from "@/lib/api/discounts"

export function useValidateDiscount() {
  return useMutation({
    mutationFn: (code: string) => discountsApi.validate(code),
  })
}
```

---

## Loading & Error States — Standard Pattern

```tsx
// Any component using a query:
const { data: products, isPending, isError } = useProducts(filters)

if (isPending) return <LoadingSpinner />
if (isError) return <EmptyState message="No se pudieron cargar los productos." />
```

Never render partial data when `isPending` — always show a spinner or skeleton.
