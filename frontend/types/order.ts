import type { Money } from "./api"

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  processing: "En preparación",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
  refunded: "Reembolsado",
}

// Transiciones que valida el backend (PATCH /orders/:id/status, solo admin)
export const ORDER_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
}

export const CANCELLABLE_STATUSES: OrderStatus[] = ["pending", "confirmed"]

export interface OrderItem {
  id: string
  orderId: string
  productId: string
  quantity: number
  unitPrice: Money
  subtotal: Money
  productName: string
  createdAt: string
}

export interface OrderAddress {
  street: string
  city: string
  state: string | null
  country: string
  zipCode: string | null
}

export interface Order {
  id: string
  userId: string
  status: OrderStatus
  subtotal: Money
  discountAmount: Money
  shippingCost: Money
  total: Money
  discountId: string | null
  shippingAddressId: string
  billingAddressId: string
  notes: string | null
  items?: OrderItem[]
  shippingAddress?: OrderAddress
  createdAt: string
  updatedAt: string
}

export interface CreateOrderInput {
  shippingAddressId: string
  billingAddressId: string
  discountCode?: string
  shippingCost?: number
  notes?: string
}

export interface OrdersParams {
  page?: number
  limit?: number
  status?: OrderStatus
  userId?: string
}
