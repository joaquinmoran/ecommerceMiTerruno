"use client"

import { useRouter } from "next/navigation"
import { ShoppingCart } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { CartLineItem } from "./cart-line-item"
import { useCart } from "@/lib/hooks/use-cart"
import { useUIStore } from "@/lib/stores/ui.store"
import { formatCurrency } from "@/lib/utils/format"
import { cartTotal } from "@/types/cart"

export function CartSheet() {
  const router = useRouter()
  const { isCartOpen, closeCart } = useUIStore()
  const { data: cart } = useCart()

  const items = cart?.items ?? []
  const total = cart ? cartTotal(cart) : 0

  const goTo = (path: string) => {
    closeCart()
    router.push(path)
  }

  return (
    <Sheet open={isCartOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent side="right" className="flex h-full flex-col p-5">
        <SheetHeader className="p-0">
          <SheetTitle className="font-heading text-lg">Tu carrito</SheetTitle>
          <SheetDescription>
            {items.length === 0
              ? "Todavía no agregaste vinos."
              : `${cart?.itemCount ?? 0} ${(cart?.itemCount ?? 0) === 1 ? "unidad" : "unidades"}`}
          </SheetDescription>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <ShoppingCart className="h-6 w-6 text-primary" />
            </div>
            <p className="text-sm text-muted-foreground">Tu carrito está vacío.</p>
            <Button variant="outline" size="sm" onClick={() => goTo("/products")}>
              Ver catálogo
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 divide-y divide-border overflow-y-auto">
              {items.map((item) => (
                <CartLineItem key={item.id} item={item} />
              ))}
            </div>

            <div className="space-y-3 pt-2">
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Total</span>
                <span className="font-heading text-xl font-semibold text-primary">
                  {formatCurrency(total)}
                </span>
              </div>
              <Button className="w-full uppercase tracking-wide" onClick={() => goTo("/checkout")}>
                Finalizar compra
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => goTo("/cart")}
              >
                Ver carrito completo
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
