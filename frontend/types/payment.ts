import type { Money } from "./api"

export type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refunded"
export type PaymentMethod = "credit_card" | "debit_card" | "paypal" | "bank_transfer" | "cash"

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  credit_card: "Tarjeta de crédito",
  debit_card: "Tarjeta de débito",
  paypal: "PayPal",
  bank_transfer: "Transferencia bancaria",
  cash: "A coordinar con el vendedor",
}

export interface Payment {
  id: string
  orderId: string
  method: PaymentMethod
  status: PaymentStatus
  amount: Money
  transactionId: string | null
  gatewayResponse: Record<string, unknown> | null
  createdAt: string
  updatedAt: string
}

export interface CreatePaymentInput {
  orderId: string
  method: PaymentMethod
  cardToken?: string
}
