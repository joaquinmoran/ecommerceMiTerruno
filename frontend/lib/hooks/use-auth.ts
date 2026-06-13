import { useAuthStore } from "@/lib/stores/auth.store"
import { authApi } from "@/lib/api/auth"

export function useAuth() {
  const { user, isAuthenticated, accessToken, refreshToken, clearAuth, getRole } = useAuthStore()

  const logout = async () => {
    try {
      if (refreshToken) await authApi.logout(refreshToken)
    } finally {
      clearAuth()
    }
  }

  return {
    user,
    isAuthenticated,
    accessToken,
    role: getRole(),
    isAdmin: getRole() === "admin",
    logout,
  }
}
