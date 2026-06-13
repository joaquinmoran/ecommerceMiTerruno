import axios, { AxiosInstance, InternalAxiosRequestConfig } from "axios"
import type { ApiResponse, PaginatedResponse } from "@/types/api"
import type { AuthTokens } from "@/types/auth"

// Con el rewrite de next.config.ts, "/api/v1" llega al backend sin CORS
const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1"

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
})

// Request interceptor: attach access token
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const { useAuthStore } = require("@/lib/stores/auth.store")
    const token: string | null = useAuthStore.getState().accessToken
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
  }
  return config
})

// Response interceptor: refresh access token on 401.
// El backend NO usa cookies — el refresh token viaja en el body y se rota en cada refresh.
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

// Auth endpoints must never trigger the refresh flow — a 401 there means wrong credentials
const AUTH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout"]

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

    const isAuthEndpoint = AUTH_PATHS.some((p) => original.url?.includes(p))
    if (
      error.response?.status !== 401 ||
      original._retry ||
      isAuthEndpoint ||
      typeof window === "undefined"
    ) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise<unknown>((resolve) => {
        refreshQueue.push((newToken) => {
          original.headers.Authorization = `Bearer ${newToken}`
          resolve(apiClient(original))
        })
      })
    }

    original._retry = true
    isRefreshing = true

    try {
      const { useAuthStore } = require("@/lib/stores/auth.store")
      const refreshToken: string | null = useAuthStore.getState().refreshToken
      if (!refreshToken) throw new Error("No refresh token")

      const { data } = await axios.post<ApiResponse<AuthTokens>>(`${BASE_URL}/auth/refresh`, {
        refreshToken,
      })
      const tokens = data.data

      useAuthStore.getState().setTokens(tokens)

      refreshQueue.forEach((cb) => cb(tokens.accessToken))
      refreshQueue = []

      original.headers.Authorization = `Bearer ${tokens.accessToken}`
      return apiClient(original)
    } catch {
      refreshQueue = []
      const { useAuthStore } = require("@/lib/stores/auth.store")
      useAuthStore.getState().clearAuth()
      window.location.href = "/login"
      return Promise.reject(error)
    } finally {
      isRefreshing = false
    }
  }
)

// Typed request helpers — always return unwrapped data
export async function apiGet<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const { data } = await apiClient.get<ApiResponse<T>>(url, { params })
  return data.data
}

export async function apiGetPaginated<T>(
  url: string,
  params?: Record<string, unknown>
): Promise<PaginatedResponse<T>> {
  const { data } = await apiClient.get<{
    success: true
    data: T[]
    meta: PaginatedResponse<T>["meta"]
  }>(url, { params })
  return { data: data.data, meta: data.meta }
}

export async function apiPost<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.post<ApiResponse<T>>(url, body)
  return data.data
}

export async function apiPut<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.put<ApiResponse<T>>(url, body)
  return data.data
}

export async function apiPatch<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.patch<ApiResponse<T>>(url, body)
  return data.data
}

export async function apiDelete<T = void>(url: string): Promise<T> {
  // DELETE devuelve 204 sin body — data es "" y data.data resulta undefined
  const { data } = await apiClient.delete<ApiResponse<T>>(url)
  return data?.data as T
}
