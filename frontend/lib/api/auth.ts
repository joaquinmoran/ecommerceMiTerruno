import { apiPost } from "./client"
import type { AuthResponse, AuthTokens, LoginInput, RegisterInput } from "@/types/auth"

export const authApi = {
  login: (body: LoginInput) => apiPost<AuthResponse>("/auth/login", body),

  register: (body: RegisterInput) => apiPost<AuthResponse>("/auth/register", body),

  refresh: (refreshToken: string) => apiPost<AuthTokens>("/auth/refresh", { refreshToken }),

  logout: (refreshToken: string) =>
    apiPost<{ message: string }>("/auth/logout", { refreshToken }),
}
