import { useMutation } from "@tanstack/react-query"
import { paymentsApi } from "@/lib/api/payments"
import type { CreatePaymentInput } from "@/types/payment"

export function useCreatePayment() {
  return useMutation({
    mutationFn: (body: CreatePaymentInput) => paymentsApi.create(body),
  })
}
