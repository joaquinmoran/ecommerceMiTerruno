export interface ApiResponse<T> {
  success: true
  data: T
}

export interface ApiError {
  success: false
  message: string
  errors?: { field: string; message: string }[]
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: PaginationMeta
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginationParams {
  page?: number
  limit?: number
}

// pg devuelve las columnas numeric como string en JSON — siempre convertir con Number()
export type Money = number | string
