import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"
import { jwtDecode } from "jwt-decode"
import type { User } from "@/types/user"
import type { JwtPayload, AuthTokens } from "@/types/auth"

// Cookie key — ASCII safe (used by middleware.ts to protect routes)
export const AUTH_COOKIE_KEY = "terruno-auth"

// Cookie storage adapter — keeps auth state readable server-side via req.cookies
const cookieStorage = {
  getItem: (name: string): string | null => {
    if (typeof document === "undefined") return null
    const match = document.cookie.match(
      new RegExp(`(?:^|;\\s*)${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`)
    )
    return match ? decodeURIComponent(match[1]) : null
  },
  setItem: (name: string, value: string): void => {
    if (typeof document !== "undefined") {
      document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${
        7 * 24 * 60 * 60
      }; SameSite=Lax`
    }
  },
  removeItem: (name: string): void => {
    if (typeof document !== "undefined") {
      document.cookie = `${name}=; path=/; max-age=0`
    }
  },
}

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: User | null
  isAuthenticated: boolean

  setTokens: (tokens: AuthTokens) => void
  setUser: (user: User) => void
  clearAuth: () => void
  getRole: () => "admin" | "customer" | null
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,

      setTokens: ({ accessToken, refreshToken }) => {
        set({ accessToken, refreshToken, isAuthenticated: true })
        try {
          const payload = jwtDecode<JwtPayload>(accessToken)
          const current = get().user
          if (current) set({ user: { ...current, role: payload.role } })
        } catch {
          // token opaco — se mantiene la sesión igualmente
        }
      },

      setUser: (user) => set({ user }),

      clearAuth: () =>
        set({ accessToken: null, refreshToken: null, user: null, isAuthenticated: false }),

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
      name: AUTH_COOKIE_KEY,
      storage: createJSONStorage(() => cookieStorage),
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
)