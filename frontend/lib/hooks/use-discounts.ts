import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { discountsApi } from "@/lib/api/discounts"
import { QK } from "@/lib/query-keys"
import type { CreateDiscountInput, UpdateDiscountInput } from "@/types/discount"

export function useDiscounts() {
  return useQuery({
    queryKey: QK.discounts(),
    queryFn: () => discountsApi.list(),
  })
}

export function useValidateDiscount() {
  return useMutation({
    mutationFn: ({ code, orderAmount }: { code: string; orderAmount: number }) =>
      discountsApi.validate(code, orderAmount),
  })
}

export function useCreateDiscount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateDiscountInput) => discountsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.discounts() }),
  })
}

export function useUpdateDiscount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & UpdateDiscountInput) =>
      discountsApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.discounts() }),
  })
}

export function useDeleteDiscount() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => discountsApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.discounts() }),
  })
}
