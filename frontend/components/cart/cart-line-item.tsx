"use client"

import Image from "next/image"
import Link from "next/link"
import { Minus, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { useUpdateCartItem, useRemoveCartItem } from "@/lib/hooks/use-cart"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { cartItemSubtotal, type CartItem } from "@/types/cart"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1474722883778-792e7990302f?w=300&q=80"

export function CartLineItem({ item }: { item: CartItem }) {
  const { mutate: updateItem, isPending: isUpdating } = useUpdateCartItem()
  const { mutate: removeItem, isPending: isRemoving } = useRemoveCartItem()

  const setQuantity = (quantity: number) => {
    if (quantity < 1) return
    updateItem(
      { productId: item.productId, quantity },
      { onError: (err) => toast.error(handleApiError(err)) }
    )
  }

  const handleRemove = () => {
    removeItem(item.productId, {
      onSuccess: () => toast.success(`${item.productName} eliminado del carrito`),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  const busy = isUpdating || isRemoving

  return (
    <div className="flex gap-3 py-4">
      <Link
        href={`/products/${item.productId}`}
        className="relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted"
      >
        <Image
          src={item.productImageUrl ?? FALLBACK_IMAGE}
          alt={item.productName}
          fill
          className="object-cover"
          sizes="64px"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between min-w-0">
        <div className="flex items-start justify-between gap-2">
          <Link
            href={`/products/${item.productId}`}
            className="text-sm font-medium text-foreground transition-colors hover:text-primary line-clamp-2"
          >
            {item.productName}
          </Link>
          <button
            onClick={handleRemove}
            disabled={busy}
            className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
            aria-label="Eliminar del carrito"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center rounded-md border border-border">
            <button
              onClick={() => setQuantity(item.quantity - 1)}
              disabled={busy || item.quantity <= 1}
              className="flex h-7 w-7 items-center justify-center text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
              aria-label="Restar unidad"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="w-7 text-center text-xs font-medium text-foreground">
              {item.quantity}
            </span>
            <button
              onClick={() => setQuantity(item.quantity + 1)}
              disabled={busy || item.quantity >= item.productStock}
              className="flex h-7 w-7 items-center justify-center text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
              aria-label="Sumar unidad"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <p className="text-sm font-semibold text-primary">
            {formatCurrency(cartItemSubtotal(item))}
          </p>
        </div>
      </div>
    </div>
  )
}
