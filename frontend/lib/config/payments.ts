import type { PaymentMethod } from "@/types/payment"

// Métodos de pago habilitados en la tienda.
// El backend soporta también credit_card y paypal — para habilitarlos, agregarlos acá.
export const ENABLED_PAYMENT_METHODS: PaymentMethod[] = [
  "debit_card",
  "bank_transfer",
  "cash",
]

// ⚠️ COMPLETAR CON TUS DATOS REALES — se muestran al cliente
// cuando elige "Transferencia bancaria" en el checkout.
export const BANK_TRANSFER_INFO = {
  banco: "Mercado Pago Banco S.A.",
  titular: "Joaquin Moran",
  cuit: "20-41322884-1",
  cbu: "000000310000963057046",
  alias: "joaco.moran.99",
}
