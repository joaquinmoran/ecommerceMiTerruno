# Skill: API Client

Sets up the Axios instance with JWT auth, automatic token refresh on 401, and typed response unwrapping.

---

## File: `lib/api/client.ts`

```ts
import axios, { AxiosInstance, AxiosRequestConfig, InternalAxiosRequestConfig } from "axios"
import { useAuthStore } from "@/lib/stores/auth.store"

const BASE_URL = process.env.NEXT_PUBLIC_API_URL!

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send refresh_token cookie automatically
  headers: { "Content-Type": "application/json" },
})

// --- Request interceptor: attach access token ---
apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// --- Response interceptor: refresh on 401 ---
let isRefreshing = false
let refreshQueue: Array<(token: string) => void> = []

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original: AxiosRequestConfig & { _retry?: boolean } = error.config

    if (error.response?.status !== 401 || original._retry) {
      return Promise.reject(error)
    }

    if (isRefreshing) {
      return new Promise((resolve) => {
        refreshQueue.push((newToken) => {
          original.headers = { ...original.headers, Authorization: `Bearer ${newToken}` }
          resolve(apiClient(original))
        })
      })
    }

    original._retry = true
    isRefreshing = true

    try {
      // refresh_token is in the httpOnly cookie — no body needed
      const { data } = await axios.post(
        `${BASE_URL}/auth/refresh`,
        {},
        { withCredentials: true }
      )
      const newAccessToken: string = data.data.accessToken

      useAuthStore.getState().setAccessToken(newAccessToken)
      refreshQueue.forEach((cb) => cb(newAccessToken))
      refreshQueue = []

      original.headers = { ...original.headers, Authorization: `Bearer ${newAccessToken}` }
      return apiClient(original)
    } catch {
      refreshQueue = []
      useAuthStore.getState().clearAuth()
      if (typeof window !== "undefined") {
        window.location.href = "/login"
      }
      return Promise.reject(error)
    } finally {
      isRefreshing = false
    }
  }
)
```

---

## Response Unwrapper

Create a typed helper used by all API functions so callers never touch the envelope:

```ts
// lib/api/client.ts (add below)
import type { ApiResponse, PaginatedResponse } from "@/types/api"

export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const { data } = await apiClient.get<ApiResponse<T>>(url, { params })
  return data.data
}

export async function getPaginated<T>(
  url: string,
  params?: Record<string, unknown>
): Promise<PaginatedResponse<T>> {
  const { data } = await apiClient.get<{ success: true; data: T[]; meta: PaginatedResponse<T>["meta"] }>(url, { params })
  return { data: data.data, meta: data.meta }
}

export async function post<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.post<ApiResponse<T>>(url, body)
  return data.data
}

export async function put<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.put<ApiResponse<T>>(url, body)
  return data.data
}

export async function patch<T>(url: string, body?: unknown): Promise<T> {
  const { data } = await apiClient.patch<ApiResponse<T>>(url, body)
  return data.data
}

export async function del<T>(url: string): Promise<T> {
  const { data } = await apiClient.delete<ApiResponse<T>>(url)
  return data.data
}
```

---

## Types: `types/api.ts`

```ts
export interface ApiResponse<T> {
  success: true
  data: T
}

export interface ApiError {
  success: false
  error: string
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface PaginationParams {
  page?: number
  limit?: number
}
```

---

## Error Handling Pattern

Handle errors in mutations (React Hook Form submit handlers / TanStack mutations). Never swallow errors silently.

```ts
import { isAxiosError } from "axios"

function handleApiError(error: unknown): string {
  if (isAxiosError(error)) {
    return error.response?.data?.error ?? "Error inesperado"
  }
  return "Error inesperado"
}
```

Use `toast.error(handleApiError(error))` in mutation `onError` callbacks.

---

## Usage in API Modules

```ts
// lib/api/products.ts
import { get, getPaginated, post, put, del } from "./client"
import type { Product } from "@/types/product"
import type { PaginationParams } from "@/types/api"

export interface ProductsParams extends PaginationParams {
  categoryId?: number
  search?: string
  minPrice?: number
  maxPrice?: number
}

export const productsApi = {
  list: (params?: ProductsParams) => getPaginated<Product>("/products", params),
  get:  (id: number) => get<Product>(`/products/${id}`),
  create: (body: CreateProductInput) => post<Product>("/products", body),
  update: (id: number, body: UpdateProductInput) => put<Product>(`/products/${id}`, body),
  remove: (id: number) => del<void>(`/products/${id}`),
}
```

Apply the same pattern to every resource module in `lib/api/`.
