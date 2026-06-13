import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { addressesApi } from "@/lib/api/addresses"
import { QK } from "@/lib/query-keys"
import { useAuthStore } from "@/lib/stores/auth.store"
import type { CreateAddressInput, UpdateAddressInput } from "@/types/address"

export function useAddresses() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: QK.addresses(),
    queryFn: addressesApi.list,
    enabled: isAuthenticated,
  })
}

export function useCreateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateAddressInput) => addressesApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}

export function useUpdateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & UpdateAddressInput) =>
      addressesApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => addressesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}

export function useSetDefaultAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => addressesApi.setDefault(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.addresses() }),
  })
}
