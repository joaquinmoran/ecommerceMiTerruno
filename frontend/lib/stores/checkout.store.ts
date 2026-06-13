import { create } from "zustand"
import type { ValidateDiscountResponse } from "@/types/discount"
import type { PaymentMethod } from "@/types/payment"

interface CheckoutState {
  shippingAddressId: string | null
  billingAddressId: string | null
  discountCode: string
  validatedDiscount: ValidateDiscountResponse | null
  paymentMethod: PaymentMethod
  notes: string

  setShippingAddress: (id: string) => void
  setBillingAddress: (id: string | null) => void
  setDiscountCode: (code: string) => void
  setValidatedDiscount: (d: ValidateDiscountResponse | null) => void
  setPaymentMethod: (m: PaymentMethod) => void
  setNotes: (notes: string) => void
  reset: () => void
}

const initialState = {
  shippingAddressId: null,
  billingAddressId: null,
  discountCode: "",
  validatedDiscount: null,
  paymentMethod: "debit_card" as PaymentMethod,
  notes: "",
}

export const useCheckoutStore = create<CheckoutState>((set) => ({
  ...initialState,
  setShippingAddress: (id) => set({ shippingAddressId: id }),
  setBillingAddress: (id) => set({ billingAddressId: id }),
  setDiscountCode: (code) => set({ discountCode: code }),
  setValidatedDiscount: (d) => set({ validatedDiscount: d }),
  setPaymentMethod: (m) => set({ paymentMethod: m }),
  setNotes: (notes) => set({ notes }),
  reset: () => set(initialState),
}))
