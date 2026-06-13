"use client"

import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ShoppingCart, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAddToCart } from "@/lib/hooks/use-cart"
import { useUIStore } from "@/lib/stores/ui.store"
import { useAuthStore } from "@/lib/stores/auth.store"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import type { Product } from "@/types/product"

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { openCart } = useUIStore()
  const { mutate: addToCart, isPending } = useAddToCart()

  const [imgError, setImgError] = useState(false)
  const isOutOfStock = product.stock === 0
  const isLowStock = product.stock > 0 && product.stock <= 5

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast("Iniciá sesión para agregar al carrito", {
        action: {
          label: "Iniciar sesión",
          onClick: () => router.push("/login?redirect=/products"),
        },
      })
      return
    }
    addToCart(
      { productId: product.id, quantity: 1 },
      {
        onSuccess: () => {
          toast.success(`${product.name} agregado al carrito`)
          openCart()
        },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-all duration-300 hover:border-primary/40 gold-glow">
      {/* Image */}
      <Link href={`/products/${product.id}`} className="relative block aspect-[3/4] overflow-hidden bg-muted">
        <Image
          src={
            !imgError && product.primaryImageUrl
              ? product.primaryImageUrl
              : "https://images.unsplash.com/photo-1474722883778-792e7990302f?w=600&q=80"
          }
          alt={product.name}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          onError={() => {
            if (process.env.NODE_ENV === "development") {
              console.warn("[ProductCard] Image load failed:", product.primaryImageUrl)
            }
            setImgError(true)
          }}
        />

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Stock badge */}
        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <Badge variant="secondary" className="bg-muted text-muted-foreground">
              Sin stock
            </Badge>
          </div>
        )}
      </Link>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 gap-3">
        {/* Category */}
        {product.categoryName && (
          <Badge
            variant="outline"
            className="w-fit border-primary/30 text-primary text-[10px] uppercase tracking-wider"
          >
            {product.categoryName}
          </Badge>
        )}

        {/* Name */}
        <Link href={`/products/${product.id}`} className="flex-1">
          <h3 className="font-heading text-base font-medium leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2">
            {product.name}
          </h3>
          {product.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
              {product.description}
            </p>
          )}
        </Link>

        {/* Price */}
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="font-heading text-xl font-semibold text-primary">
              {formatCurrency(Number(product.price))}
            </p>
            {isLowStock && (
              <p className="flex items-center gap-1 text-[11px] text-amber-400">
                <AlertCircle className="h-3 w-3" />
                Últimas {product.stock} unidades
              </p>
            )}
          </div>
        </div>

        {/* Add to cart */}
        <Button
          size="sm"
          disabled={isOutOfStock || isPending}
          onClick={handleAddToCart}
          className={cn(
            "w-full gap-2 text-xs font-medium uppercase tracking-wide transition-all",
            isOutOfStock
              ? "cursor-not-allowed bg-muted text-muted-foreground"
              : "bg-primary text-primary-foreground hover:bg-primary/90"
          )}
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          {isPending ? "Agregando..." : isOutOfStock ? "Sin stock" : "Agregar al carrito"}
        </Button>
      </div>
    </article>
  )
}
