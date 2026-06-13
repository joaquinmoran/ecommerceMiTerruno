import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { ordersApi } from "@/lib/api/orders"
import { QK } from "@/lib/query-keys"
import { useAuthStore } from "@/lib/stores/auth.store"
import type { CreateOrderInput, OrderStatus, OrdersParams } from "@/types/order"

export function useOrders(params?: OrdersParams) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: QK.orders.list(params),
    queryFn: () => ordersApi.list(params),
    enabled: isAuthenticated,
  })
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: QK.orders.detail(id),
    queryFn: () => ordersApi.get(id),
    enabled: !!id,
  })
}

export function useCreateOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body: CreateOrderInput) => ordersApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: QK.orders.all() })
      qc.invalidateQueries({ queryKey: QK.cart() })
    },
  })
}

export function useCancelOrder() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => ordersApi.cancel(id),
    onSuccess: (_data, id) => {
      qc.invalidateQueries({ queryKey: QK.orders.all() })
      qc.invalidateQueries({ queryKey: QK.orders.detail(id) })
    },
  })
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) =>
      ordersApi.updateStatus(id, status),
    onSuccess: (_data, { id }) => {
      qc.invalidateQueries({ queryKey: QK.orders.all() })
      qc.invalidateQueries({ queryKey: QK.orders.detail(id) })
    },
  })
}
