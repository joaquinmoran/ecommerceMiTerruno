# Skill: State Management (Zustand)

Three stores cover all client-side state. Server state (products, orders, cart data) lives in TanStack Query — not here.

---

## Rule of Thumb

| State type | Where |
|---|---|
| Server data (products, orders, cart from API) | TanStack Query |
| User session, tokens, role | `auth.store.ts` (Zustand + persist) |
| UI chrome (cart sheet open, modal, toast) | `ui.store.ts` (Zustand, no persist) |
| Checkout local draft (address, discount code before order submit) | `checkout.store.ts` (Zustand, session only) |

---

## Auth Store — `lib/stores/auth.store.ts`

See `.claude/skills/auth.md` for the full implementation. Key shape:

```ts
interface AuthState {
  accessToken: string | null
  user: User | null
  isAuthenticated: boolean
  setAccessToken: (token: string) => void
  setUser: (user: User) => void
  clearAuth: () => void
  getRole: () => "admin" | "customer" | null
}
```

Persisted to `localStorage` under key `mi-terruño-auth`. Only `accessToken`, `user`, and `isAuthenticated` are persisted.

---

## UI Store — `lib/stores/ui.store.ts`

```ts
import { create } from "zustand"

interface UIState {
  isCartOpen: boolean
  openCart: () => void
  closeCart: () => void
  toggleCart: () => void

  isMobileMenuOpen: boolean
  toggleMobileMenu: () => void
  closeMobileMenu: () => void
}

export const useUIStore = create<UIState>((set) => ({
  isCartOpen: false,
  openCart: () => set({ isCartOpen: true }),
  closeCart: () => set({ isCartOpen: false }),
  toggleCart: () => set((s) => ({ isCartOpen: !s.isCartOpen })),

  isMobileMenuOpen: false,
  toggleMobileMenu: () => set((s) => ({ isMobileMenuOpen: !s.isMobileMenuOpen })),
  closeMobileMenu: () => set({ isMobileMenuOpen: false }),
}))
```

---

## Checkout Store — `lib/stores/checkout.store.ts`

Holds ephemeral checkout draft state. Cleared after order is created.

```ts
import { create } from "zustand"
import type { Address } from "@/types/address"

interface DiscountInfo {
  code: string
  discountAmount: number
  discountType: "percentage" | "fixed"
}

interface CheckoutState {
  selectedAddressId: number | null
  discountCode: string
  validatedDiscount: DiscountInfo | null
  notes: string

  setAddress: (id: number) => void
  setDiscountCode: (code: string) => void
  setValidatedDiscount: (d: DiscountInfo | null) => void
  setNotes: (notes: string) => void
  reset: () => void
}

const initialState = {
  selectedAddressId: null,
  discountCode: "",
  validatedDiscount: null,
  notes: "",
}

export const useCheckoutStore = create<CheckoutState>((set) => ({
  ...initialState,
  setAddress: (id) => set({ selectedAddressId: id }),
  setDiscountCode: (code) => set({ discountCode: code }),
  setValidatedDiscount: (d) => set({ validatedDiscount: d }),
  setNotes: (notes) => set({ notes }),
  reset: () => set(initialState),
}))
```

Call `useCheckoutStore.getState().reset()` in the `onSuccess` callback of `useCreateOrder`.

---

## Accessing Stores Outside React

Zustand stores expose `.getState()` for use outside components (e.g., Axios interceptors, middleware):

```ts
// In Axios interceptor — NOT a React component, can't use hooks
const token = useAuthStore.getState().accessToken
```

Inside React components, always use the hook form: `useAuthStore((s) => s.accessToken)`.

---

## Selector Pattern

Subscribe to a slice of state to avoid unnecessary re-renders:

```ts
// Good — re-renders only when isAuthenticated changes
const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

// Avoid — re-renders on any store change
const store = useAuthStore()
```

---

## Cart Item Count Badge

Derive from TanStack Query cart data, not a Zustand store:

```ts
// components/layout/cart-badge.tsx
"use client"
import { useCart } from "@/lib/hooks/use-cart"

export function CartBadge() {
  const { data: cart } = useCart()
  const count = cart?.items?.reduce((sum, item) => sum + item.quantity, 0) ?? 0
  if (!count) return null
  return (
    <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
      {count > 99 ? "99+" : count}
    </span>
  )
}
```
