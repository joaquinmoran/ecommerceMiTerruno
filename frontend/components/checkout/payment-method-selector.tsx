"use client"

import { CreditCard, Landmark, MessageCircle } from "lucide-react"
import { cn } from "@/lib/utils"
import { ENABLED_PAYMENT_METHODS, BANK_TRANSFER_INFO } from "@/lib/config/payments"
import { PAYMENT_METHOD_LABELS, type PaymentMethod } from "@/types/payment"

const METHOD_ICONS: Partial<Record<PaymentMethod, React.ComponentType<{ className?: string }>>> = {
  credit_card: CreditCard,
  debit_card: CreditCard,
  bank_transfer: Landmark,
  cash: MessageCircle,
}

const METHOD_HINTS: Partial<Record<PaymentMethod, string>> = {
  credit_card: "Visa, Mastercard, Amex",
  debit_card: "Débito Visa o Maestro",
  bank_transfer: "Te mostramos los datos de la cuenta",
  cash: "Coordinás la entrega y el pago directamente con nosotros",
}

function BankTransferDetails() {
  const rows = [
    { label: "Banco", value: BANK_TRANSFER_INFO.banco },
    { label: "Titular", value: BANK_TRANSFER_INFO.titular },
    { label: "CUIT", value: BANK_TRANSFER_INFO.cuit },
    { label: "CBU", value: BANK_TRANSFER_INFO.cbu },
    { label: "Alias", value: BANK_TRANSFER_INFO.alias },
  ]

  return (
    <div className="mt-2 rounded-lg border border-primary/30 bg-primary/5 p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Datos para la transferencia
      </p>
      <dl className="mt-3 space-y-1.5">
        {rows.map((row) => (
          <div key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="font-mono text-foreground">{row.value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        Una vez realizada la transferencia, enviá el comprobante junto con tu número de pedido.
        El pedido se confirma al acreditarse el pago.
      </p>
    </div>
  )
}

interface PaymentMethodSelectorProps {
  value: PaymentMethod
  onChange: (method: PaymentMethod) => void
}

export function PaymentMethodSelector({ value, onChange }: PaymentMethodSelectorProps) {
  return (
    <div className="space-y-2">
      {ENABLED_PAYMENT_METHODS.map((method) => {
        const Icon = METHOD_ICONS[method] ?? CreditCard
        const selected = value === method
        return (
          <div key={method}>
            <button
              type="button"
              onClick={() => onChange(method)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              )}
            >
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border",
                  selected
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-medium text-foreground">
                  {PAYMENT_METHOD_LABELS[method]}
                </span>
                {METHOD_HINTS[method] && (
                  <span className="block text-xs text-muted-foreground">
                    {METHOD_HINTS[method]}
                  </span>
                )}
              </span>
              <span
                className={cn(
                  "h-4 w-4 rounded-full border-2",
                  selected ? "border-primary bg-primary" : "border-muted-foreground/40"
                )}
              />
            </button>

            {method === "bank_transfer" && selected && <BankTransferDetails />}
          </div>
        )
      })}
    </div>
  )
}
