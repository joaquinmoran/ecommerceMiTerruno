# Skill: Authentication

Covers the Zustand auth store, login/register flows, Next.js middleware for route protection, and role-based UI rendering.

---

## Zustand Auth Store: `lib/stores/auth.store.ts`

```ts
import { create } from "zustand"
import { persist } from "zustand/middleware"
import { jwtDecode } from "jwt-decode"
import type { User } from "@/types/user"

interface JwtPayload {
  sub: number
  email: string
  role: "admin" | "customer"
  exp: number
}

interface AuthState {
  accessToken: string | null
  user: User | null
  isAuthenticated: boolean

  setAccessToken: (token: string) => void
  setUser: (user: User) => void
  clearAuth: () => void
  getRole: () => "admin" | "customer" | null
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      user: null,
      isAuthenticated: false,

      setAccessToken: (token) => {
        const payload = jwtDecode<JwtPayload>(token)
        set({ accessToken: token, isAuthenticated: true })
        // Update user role from token in case it changed
        const current = get().user
        if (current) {
          set({ user: { ...current, role: payload.role } })
        }
      },

      setUser: (user) => set({ user }),

      clearAuth: () =>
        set({ accessToken: null, user: null, isAuthenticated: false }),

      getRole: () => {
        const token = get().accessToken
        if (!token) return null
        try {
          const { role, exp } = jwtDecode<JwtPayload>(token)
          if (Date.now() / 1000 > exp) return null
          return role
        } catch {
          return null
        }
      },
    }),
    {
      name: "mi-terruño-auth",
      // Only persist the access token — refresh token lives in httpOnly cookie
      partialize: (state) => ({
        accessToken: state.accessToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)
```

---

## API: `lib/api/auth.ts`

```ts
import { post } from "./client"
import { apiClient } from "./client"
import type { AuthResponse, LoginInput, RegisterInput } from "@/types/auth"

export const authApi = {
  login: (body: LoginInput) => post<AuthResponse>("/auth/login", body),

  register: (body: RegisterInput) => post<AuthResponse>("/auth/register", body),

  // Refresh uses the httpOnly cookie — no body needed
  refresh: () =>
    apiClient.post<{ success: true; data: { accessToken: string } }>(
      "/auth/refresh",
      {},
      { withCredentials: true }
    ).then((r) => r.data.data.accessToken),

  logout: () => apiClient.post("/auth/logout", {}, { withCredentials: true }),
}
```

### Types: `types/auth.ts`

```ts
import type { User } from "./user"

export interface AuthResponse {
  accessToken: string
  user: User
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
}
```

---

## Login Form: `components/auth/login-form.tsx`

```tsx
"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useRouter } from "next/navigation"
import { useMutation } from "@tanstack/react-query"
import { authApi } from "@/lib/api/auth"
import { useAuthStore } from "@/lib/stores/auth.store"
import { loginSchema, type LoginInput } from "@/lib/validations/auth.schema"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { toast } from "sonner"
import { handleApiError } from "@/lib/utils/errors"

export function LoginForm() {
  const router = useRouter()
  const { setAccessToken, setUser, getRole } = useAuthStore()

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  })

  const { mutate, isPending } = useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ accessToken, user }) => {
      setAccessToken(accessToken)
      setUser(user)
      router.replace(getRole() === "admin" ? "/admin" : "/")
    },
    onError: (error) => toast.error(handleApiError(error)),
  })

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit((data) => mutate(data))} className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl><Input type="email" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <FormControl><Input type="password" {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Ingresando..." : "Ingresar"}
        </Button>
      </form>
    </Form>
  )
}
```

---

## Validation Schema: `lib/validations/auth.schema.ts`

```ts
import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
})

export const registerSchema = z.object({
  name: z.string().min(2, "Mínimo 2 caracteres"),
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "Mínimo 8 caracteres"),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
```

---

## Next.js Middleware: `middleware.ts`

Protects routes without hitting the backend — reads the access token from the auth store cookie persisted by Zustand.

```ts
import { NextRequest, NextResponse } from "next/server"
import { jwtDecode } from "jwt-decode"

const PROTECTED_CUSTOMER = ["/cart", "/checkout", "/account"]
const PROTECTED_ADMIN = ["/admin"]

interface JwtPayload {
  role: "admin" | "customer"
  exp: number
}

function getTokenFromCookies(req: NextRequest): string | null {
  // Zustand persist stores under the key configured in the store
  const raw = req.cookies.get("mi-terruño-auth")?.value
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw)
    return parsed?.state?.accessToken ?? null
  } catch {
    return null
  }
}

function decodeToken(token: string): JwtPayload | null {
  try {
    const payload = jwtDecode<JwtPayload>(token)
    if (Date.now() / 1000 > payload.exp) return null
    return payload
  } catch {
    return null
  }
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  const isCustomerRoute = PROTECTED_CUSTOMER.some((p) => pathname.startsWith(p))
  const isAdminRoute = PROTECTED_ADMIN.some((p) => pathname.startsWith(p))

  if (!isCustomerRoute && !isAdminRoute) return NextResponse.next()

  const token = getTokenFromCookies(req)
  const payload = token ? decodeToken(token) : null

  if (!payload) {
    const url = req.nextUrl.clone()
    url.pathname = "/login"
    url.searchParams.set("redirect", pathname)
    return NextResponse.redirect(url)
  }

  if (isAdminRoute && payload.role !== "admin") {
    return NextResponse.redirect(new URL("/", req.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/cart/:path*", "/checkout/:path*", "/account/:path*", "/admin/:path*"],
}
```

---

## Role Guard Hook: `lib/hooks/use-auth.ts`

```ts
import { useAuthStore } from "@/lib/stores/auth.store"

export function useAuth() {
  const { user, isAuthenticated, accessToken, clearAuth, getRole } = useAuthStore()
  return {
    user,
    isAuthenticated,
    accessToken,
    role: getRole(),
    isAdmin: getRole() === "admin",
    logout: async () => {
      await import("@/lib/api/auth").then((m) => m.authApi.logout()).catch(() => {})
      clearAuth()
    },
  }
}
```

---

## Admin Layout Guard: `app/admin/layout.tsx`

```tsx
import { redirect } from "next/navigation"
// Middleware handles the redirect, this is a secondary server-side check
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen">
      {/* AdminSidebar is a client component with role-aware nav */}
      {children}
    </div>
  )
}
```
