import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { reviewsApi } from "@/lib/api/reviews"
import { QK } from "@/lib/query-keys"
import type { CreateReviewInput, UpdateReviewInput } from "@/types/review"
import type { PaginationParams } from "@/types/api"

export function useProductReviews(productId: string, params?: PaginationParams) {
  return useQuery({
    queryKey: QK.reviews.byProduct(productId, params),
    queryFn: () => reviewsApi.listByProduct(productId, params),
    enabled: !!productId,
  })
}

export function useCreateReview(productId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateReviewInput) => reviewsApi.create(productId, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", { productId }] })
      qc.invalidateQueries({ queryKey: QK.products.detail(productId) })
    },
  })
}

export function useUpdateReview(productId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & UpdateReviewInput) =>
      reviewsApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", { productId }] })
      qc.invalidateQueries({ queryKey: QK.products.detail(productId) })
    },
  })
}

export function useDeleteReview(productId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => reviewsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews", { productId }] })
      qc.invalidateQueries({ queryKey: QK.products.detail(productId) })
    },
  })
}
