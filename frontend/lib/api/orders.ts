import { apiGet, apiGetPaginated, apiPost, apiPatch } from "./client"
import type { Order, CreateOrderInput, OrderStatus, OrdersParams } from "@/types/order"
import type { PaginatedResponse } from "@/types/api"

export const ordersApi = {
  list: (params?: OrdersParams): Promise<PaginatedResponse<Order>> =>
    apiGetPaginated<Order>("/orders", params as Record<string, unknown>),

  get: (id: string): Promise<Order> => apiGet<Order>(`/orders/${id}`),

  create: (body: CreateOrderInput): Promise<Order> => apiPost<Order>("/orders", body),

  cancel: (id: string): Promise<Order> => apiPost<Order>(`/orders/${id}/cancel`),

  updateStatus: (id: string, status: OrderStatus): Promise<Order> =>
    apiPatch<Order>(`/orders/${id}/status`, { status }),
}
