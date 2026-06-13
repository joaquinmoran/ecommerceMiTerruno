import { apiGetPaginated, apiPost, apiPut, apiDelete } from "./client"
import type { ReviewWithUser, CreateReviewInput, UpdateReviewInput } from "@/types/review"
import type { PaginatedResponse, PaginationParams } from "@/types/api"

export const reviewsApi = {
  listByProduct: (
    productId: string,
    params?: PaginationParams
  ): Promise<PaginatedResponse<ReviewWithUser>> =>
    apiGetPaginated<ReviewWithUser>(`/reviews/product/${productId}`, params as Record<string, unknown>),

  create: (productId: string, body: CreateReviewInput): Promise<ReviewWithUser> =>
    apiPost<ReviewWithUser>(`/reviews/product/${productId}`, body),

  update: (id: string, body: UpdateReviewInput): Promise<ReviewWithUser> =>
    apiPut<ReviewWithUser>(`/reviews/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/reviews/${id}`),
}
