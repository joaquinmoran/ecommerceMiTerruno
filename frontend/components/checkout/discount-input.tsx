"use client"

import { TicketPercent, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useValidateDiscount } from "@/lib/hooks/use-discounts"
import { useCheckoutStore } from "@/lib/stores/checkout.store"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"

export function DiscountInput({ orderAmount }: { orderAmount: number }) {
  const { discountCode, validatedDiscount, setDiscountCode, setValidatedDiscount } =
    useCheckoutStore()
  const { mutate: validate, isPending } = useValidateDiscount()

  const handleApply = () => {
    const code = discountCode.trim().toUpperCase()
    if (!code) return
    validate(
      { code, orderAmount },
      {
        onSuccess: (result) => {
          setValidatedDiscount(result)
          toast.success(
            `Cupón ${result.discount.code} aplicado: -${formatCurrency(result.discountAmount)}`
          )
        },
        onError: (err) => {
          setValidatedDiscount(null)
          toast.error(handleApiError(err))
        },
      }
    )
  }

  if (validatedDiscount) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-emerald-500/40 bg-emerald-500/5 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <TicketPercent className="h-4 w-4 text-emerald-500" />
          <div>
            <p className="text-sm font-medium text-foreground">
              {validatedDiscount.discount.code}
            </p>
            <p className="text-xs text-emerald-500">
              -{formatCurrency(validatedDiscount.discountAmount)}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setValidatedDiscount(null)
            setDiscountCode("")
          }}
          className="rounded-md p-1 text-muted-foreground transition-colors hover:text-destructive"
          aria-label="Quitar cupón"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      <Input
        placeholder="Código de descuento"
        value={discountCode}
        onChange={(e) => setDiscountCode(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault()
            handleApply()
          }
        }}
        className="uppercase placeholder:normal-case"
      />
      <Button
        type="button"
        variant="outline"
        onClick={handleApply}
        disabled={isPending || !discountCode.trim()}
      >
        {isPending ? "Validando..." : "Aplicar"}
      </Button>
    </div>
  )
}
