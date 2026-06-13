"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { CartLineItem } from "./cart-line-item"
import { useCart, useClearCart } from "@/lib/hooks/use-cart"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { cartTotal } from "@/types/cart"

export function CartView() {
  const router = useRouter()
  const { data: cart, isPending } = useCart()
  const { mutate: clearCart, isPending: isClearing } = useClearCart()

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const items = cart?.items ?? []
  const total = cart ? cartTotal(cart) : 0

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState
          message="Tu carrito está vacío"
          description="Explorá el catálogo y agregá tus vinos favoritos."
          action={
            <Button variant="outline" onClick={() => router.push("/products")}>
              Ver catálogo
            </Button>
          }
        />
      </div>
    )
  }

  const handleClear = () => {
    clearCart(undefined, {
      onSuccess: () => toast.success("Carrito vaciado"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-heading text-3xl font-semibold text-foreground">Tu carrito</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={handleClear}
          disabled={isClearing}
          className="gap-1.5 text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Vaciar carrito
        </Button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="divide-y divide-border rounded-xl border border-border bg-card px-5">
          {items.map((item) => (
            <CartLineItem key={item.id} item={item} />
          ))}
        </div>

        <aside className="h-fit rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-medium text-foreground">Resumen</h2>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-muted-foreground">
              <span>
                Subtotal ({cart?.itemCount} {(cart?.itemCount ?? 0) === 1 ? "unidad" : "unidades"})
              </span>
              <span>{formatCurrency(total)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Envío</span>
              <span>Se calcula en el checkout</span>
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
            onClick={() => router.push("/checkout")}
          >
            Finalizar compra
          </Button>
          <Link
            href="/products"
            className="mt-3 block text-center text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            Seguir comprando
          </Link>
        </aside>
      </div>
    </div>
  )
}
