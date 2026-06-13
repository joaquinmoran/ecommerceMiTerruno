import { apiGet, apiPost, apiPut, apiDelete } from "./client"
import type { Category, CreateCategoryInput, UpdateCategoryInput } from "@/types/category"

export const categoriesApi = {
  list: (): Promise<Category[]> => apiGet<Category[]>("/categories"),

  get: (id: string): Promise<Category> => apiGet<Category>(`/categories/${id}`),

  create: (body: CreateCategoryInput): Promise<Category> => apiPost<Category>("/categories", body),

  update: (id: string, body: UpdateCategoryInput): Promise<Category> =>
    apiPut<Category>(`/categories/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/categories/${id}`),
}
