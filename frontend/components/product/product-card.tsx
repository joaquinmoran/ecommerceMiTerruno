"use client"

import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { AlertCircle } from "lucide-react"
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
        action: { label: "Iniciar sesión", onClick: () => router.push("/login?redirect=/products") },
      })
      return
    }
    addToCart(
      { productId: product.id, quantity: 1 },
      {
        onSuccess: () => { toast.success(`${product.name} agregado al carrito`); openCart() },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  const hasImage = !imgError && !!product.primaryImageUrl

  return (
    <article className="group relative flex flex-col overflow-hidden border border-border bg-card transition-all duration-300 hover:border-primary/50">
      {/* Image — fondo blanco + gradientes que fundiden los bordes en el fondo oscuro */}
      <Link href={`/products/${product.id}`} className="relative block aspect-[3/4] overflow-hidden bg-white">
        {hasImage ? (
          <Image
            src={product.primaryImageUrl!}
            alt={product.name}
            fill
            className="object-contain transition-transform duration-500 group-hover:scale-105 mix-blend-multiply"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            onError={() => setImgError(true)}
          />
        ) : (
          <Image
            src="https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400&q=80"
            alt="Vino Mi Terruño"
            fill
            className="object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        )}

        {/* Gradientes que "queman" el fondo blanco hacia el color del card — simula transparencia */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-card to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1/5 bg-gradient-to-b from-card to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 left-0 w-1/5 bg-gradient-to-r from-card to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-1/5 bg-gradient-to-l from-card to-transparent" />

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Sin stock */}
        {isOutOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/70">
            <span className="border border-border px-3 py-1 text-[10px] uppercase tracking-widest text-muted-foreground">
              Sin stock
            </span>
          </div>
        )}
      </Link>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4 gap-3 border-t border-border">
        {product.categoryName && (
          <span className="text-[9px] font-medium uppercase tracking-[.2em] text-muted-foreground">
            {product.categoryName}
          </span>
        )}

        <Link href={`/products/${product.id}`} className="flex-1">
          <h3
            className="text-lg font-normal leading-snug text-foreground transition-colors group-hover:text-primary line-clamp-2"
            style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
          >
            {product.name}
          </h3>
          {product.description && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </Link>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
          <div>
            <p
              className="text-xl font-light text-foreground"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              {formatCurrency(Number(product.price))}
            </p>
            {isLowStock && (
              <p className="flex items-center gap-1 text-[10px] text-amber-400 mt-0.5">
                <AlertCircle className="h-3 w-3" />
                Últimas {product.stock} unidades
              </p>
            )}
          </div>

          <button
            disabled={isOutOfStock || isPending}
            onClick={handleAddToCart}
            className={cn(
              "h-9 w-9 flex items-center justify-center border text-sm font-light transition-all duration-200",
              isOutOfStock
                ? "cursor-not-allowed border-border text-muted-foreground"
                : "border-border text-muted-foreground hover:border-primary hover:bg-primary hover:text-primary-foreground"
            )}
            aria-label="Agregar al carrito"
          >
            {isPending ? (
              <span className="h-3 w-3 animate-spin rounded-full border border-current border-t-transparent" />
            ) : (
              "+"
            )}
          </button>
        </div>
      </div>
    </article>
  )
}
