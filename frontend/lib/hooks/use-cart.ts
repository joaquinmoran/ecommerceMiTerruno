import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { cartApi } from "@/lib/api/cart"
import { QK } from "@/lib/query-keys"
import { useAuthStore } from "@/lib/stores/auth.store"
import type { AddToCartInput, UpdateCartItemInput } from "@/types/cart"

export function useCart() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: QK.cart(),
    queryFn: cartApi.get,
    enabled: isAuthenticated,
  })
}

export function useAddToCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: AddToCartInput) => cartApi.addItem(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useUpdateCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ productId, ...body }: { productId: string } & UpdateCartItemInput) =>
      cartApi.updateItem(productId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useRemoveCartItem() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (productId: string) => cartApi.removeItem(productId),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}

export function useClearCart() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: cartApi.clear,
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.cart() }),
  })
}
