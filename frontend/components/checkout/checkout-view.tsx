"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { AddressSelector } from "./address-selector"
import { DiscountInput } from "./discount-input"
import { PaymentMethodSelector } from "./payment-method-selector"
import { useCart } from "@/lib/hooks/use-cart"
import { useAddresses } from "@/lib/hooks/use-addresses"
import { useCreateOrder } from "@/lib/hooks/use-orders"
import { useCreatePayment } from "@/lib/hooks/use-payments"
import { useCheckoutStore } from "@/lib/stores/checkout.store"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { cartTotal } from "@/types/cart"

const textareaCls =
  "w-full rounded-lg border border-input bg-input px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground/60 transition-colors focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 min-h-20 resize-y"

function SectionCard({
  step,
  title,
  children,
}: {
  step: number
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2.5 font-heading text-lg font-medium text-foreground">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {step}
        </span>
        {title}
      </h2>
      {children}
    </section>
  )
}

export function CheckoutView() {
  const router = useRouter()
  const { data: cart, isPending: cartPending } = useCart()
  const { data: addresses, isPending: addressesPending } = useAddresses()
  const { mutateAsync: createOrder } = useCreateOrder()
  const { mutateAsync: createPayment } = useCreatePayment()

  const {
    shippingAddressId,
    billingAddressId,
    validatedDiscount,
    paymentMethod,
    notes,
    setShippingAddress,
    setBillingAddress,
    setPaymentMethod,
    setNotes,
    reset,
  } = useCheckoutStore()

  const [sameBilling, setSameBilling] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Preseleccionar la dirección predeterminada al cargar
  useEffect(() => {
    if (!shippingAddressId && addresses?.length) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0]
      setShippingAddress(def.id)
    }
  }, [addresses, shippingAddressId, setShippingAddress])

  if (cartPending || addressesPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const items = cart?.items ?? []
  if (items.length === 0 && !isSubmitting) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState
          message="Tu carrito está vacío"
          description="Agregá vinos antes de pasar por el checkout."
          action={
            <Button variant="outline" onClick={() => router.push("/products")}>
              Ver catálogo
            </Button>
          }
        />
      </div>
    )
  }

  const subtotal = cart ? cartTotal(cart) : 0
  const discountAmount = validatedDiscount?.discountAmount ?? 0
  const shippingCost = 0
  const total = Math.max(0, subtotal - discountAmount) + shippingCost

  const effectiveBillingId = sameBilling ? shippingAddressId : billingAddressId

  const handleConfirm = async () => {
    if (!shippingAddressId) {
      toast.error("Seleccioná una dirección de envío")
      return
    }
    if (!effectiveBillingId) {
      toast.error("Seleccioná una dirección de facturación")
      return
    }

    setIsSubmitting(true)
    let orderId: string | null = null
    try {
      const order = await createOrder({
        shippingAddressId,
        billingAddressId: effectiveBillingId,
        discountCode: validatedDiscount?.discount.code,
        shippingCost,
        notes: notes.trim() || undefined,
      })
      orderId = order.id

      await createPayment({ orderId: order.id, method: paymentMethod })

      reset()
      router.push(`/checkout/success?orderId=${order.id}`)
    } catch (err) {
      toast.error(handleApiError(err))
      if (orderId) {
        // La orden se creó pero el pago falló — llevamos al usuario a su pedido
        reset()
        router.push(`/account/orders/${orderId}`)
      } else {
        setIsSubmitting(false)
      }
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-heading text-3xl font-semibold text-foreground">
        Finalizar compra
      </h1>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <SectionCard step={1} title="Dirección de envío">
            <AddressSelector
              addresses={addresses ?? []}
              selectedId={shippingAddressId}
              onSelect={setShippingAddress}
            />

            <label className="mt-4 flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={sameBilling}
                onChange={(e) => setSameBilling(e.target.checked)}
                className="h-4 w-4 rounded border-input accent-primary"
              />
              <span className="text-sm text-foreground">
                Usar la misma dirección para facturación
              </span>
            </label>

            {!sameBilling && (
              <div className="mt-4 border-t border-border pt-4">
                <p className="mb-3 text-sm font-medium text-foreground">
                  Dirección de facturación
                </p>
                <AddressSelector
                  addresses={addresses ?? []}
                  selectedId={billingAddressId}
                  onSelect={setBillingAddress}
                />
              </div>
            )}
          </SectionCard>

          <SectionCard step={2} title="Método de pago">
            <PaymentMethodSelector value={paymentMethod} onChange={setPaymentMethod} />
          </SectionCard>

          <SectionCard step={3} title="Notas del pedido">
            <textarea
              placeholder="Indicaciones para la entrega, horarios, etc. (opcional)"
              className={textareaCls}
              value={notes}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
            />
          </SectionCard>
        </div>

        {/* Summary */}
        <aside className="h-fit space-y-5">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-heading text-lg font-medium text-foreground">Tu pedido</h2>

            <ul className="mt-4 space-y-2.5">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-sm">
                  <span className="text-muted-foreground">
                    {item.quantity} × {item.productName}
                  </span>
                  <span className="shrink-0 font-medium text-foreground">
                    {formatCurrency(Number(item.productPrice) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <Separator className="my-4" />

            <DiscountInput orderAmount={subtotal} />

            <Separator className="my-4" />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>Descuento ({validatedDiscount?.discount.code})</span>
                  <span>-{formatCurrency(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Envío</span>
                <span>{shippingCost === 0 ? "Gratis" : formatCurrency(shippingCost)}</span>
              </div>
            </div>

            <Separator className="my-4" />

            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-heading text-2xl font-semibold text-primary">
                {formatCurrency(total)}
              </span>
            </div>

            <Button
              className="mt-5 w-full uppercase tracking-wide"
              size="lg"
              onClick={handleConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting
                ? "Procesando..."
                : paymentMethod === "debit_card"
                  ? "Pagar con débito"
                  : "Confirmar pedido"}
            </Button>

            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              {paymentMethod === "bank_transfer"
                ? "Confirmá el pedido y realizá la transferencia con los datos indicados."
                : paymentMethod === "cash"
                  ? "Confirmá el pedido y coordinamos la entrega y el pago con vos."
                  : "Pago procesado en entorno de prueba — no se realizan cargos reales."}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
