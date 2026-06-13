import { apiGet, apiPost } from "./client"
import type { Payment, CreatePaymentInput } from "@/types/payment"

export const paymentsApi = {
  create: (body: CreatePaymentInput): Promise<Payment> => apiPost<Payment>("/payments", body),

  get: (id: string): Promise<Payment> => apiGet<Payment>(`/payments/${id}`),
}
