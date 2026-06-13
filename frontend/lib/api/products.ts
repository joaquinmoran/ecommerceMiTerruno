import { apiGet, apiGetPaginated, apiPost, apiPut, apiDelete } from "./client"
import type { Product, CreateProductInput, UpdateProductInput, ProductsParams, ProductImage, AddImageInput } from "@/types/product"
import type { PaginatedResponse } from "@/types/api"

export const productsApi = {
  list: (params?: ProductsParams): Promise<PaginatedResponse<Product>> =>
    apiGetPaginated<Product>("/products", params as Record<string, unknown>),

  get: (id: string): Promise<Product> => apiGet<Product>(`/products/${id}`),

  create: (body: CreateProductInput): Promise<Product> => apiPost<Product>("/products", body),

  update: (id: string, body: UpdateProductInput): Promise<Product> =>
    apiPut<Product>(`/products/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/products/${id}`),

  addImage: (productId: string, body: AddImageInput): Promise<ProductImage> =>
    apiPost<ProductImage>(`/products/${productId}/images`, body),
}
