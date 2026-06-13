"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, Minus, Plus, ShoppingCart, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { StarRating } from "@/components/shared/star-rating"
import { ReviewSection } from "@/components/product/review-section"
import { useProduct } from "@/lib/hooks/use-products"
import { useAddToCart } from "@/lib/hooks/use-cart"
import { useAuthStore } from "@/lib/stores/auth.store"
import { useUIStore } from "@/lib/stores/ui.store"
import { formatCurrency } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1474722883778-792e7990302f?w=900&q=80"

export function ProductDetail({ id }: { id: string }) {
  const router = useRouter()
  const { data: product, isPending, isError } = useProduct(id)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const { openCart } = useUIStore()
  const { mutate: addToCart, isPending: isAdding } = useAddToCart()

  const [quantity, setQuantity] = useState(1)
  const [activeImage, setActiveImage] = useState(0)

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState
          message="No encontramos este vino"
          description="Puede que ya no esté disponible."
          action={
            <Button variant="outline" onClick={() => router.push("/products")}>
              Volver al catálogo
            </Button>
          }
        />
      </div>
    )
  }

  const images = product.images?.length
    ? product.images
    : product.primaryImageUrl
      ? [{ id: "primary", url: product.primaryImageUrl, altText: product.name }]
      : []
  const currentImage = images[activeImage]?.url ?? FALLBACK_IMAGE

  const isOutOfStock = product.stock === 0
  const isLowStock = product.stock > 0 && product.stock <= 5

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      toast("Iniciá sesión para agregar al carrito", {
        action: {
          label: "Iniciar sesión",
          onClick: () => router.push(`/login?redirect=/products/${product.id}`),
        },
      })
      return
    }
    addToCart(
      { productId: product.id, quantity },
      {
        onSuccess: () => {
          toast.success(`${product.name} agregado al carrito`)
          openCart()
        },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  const details: { label: string; value: string | null }[] = [
    { label: "Bodega", value: product.winery },
    { label: "Varietal", value: product.grapeVariety },
    { label: "Región", value: product.region },
    { label: "País", value: product.country },
    { label: "Cosecha", value: product.vintageYear ? String(product.vintageYear) : null },
    {
      label: "Alcohol",
      value: product.alcoholContent ? `${Number(product.alcoholContent)}%` : null,
    },
    { label: "Volumen", value: product.volumeMl ? `${product.volumeMl} ml` : null },
    { label: "SKU", value: product.sku },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <Link
        href="/products"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver al catálogo
      </Link>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Gallery */}
        <div className="space-y-3">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-muted">
            <Image
              src={currentImage}
              alt={images[activeImage]?.altText ?? product.name}
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
              priority
            />
            {isOutOfStock && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/70">
                <Badge variant="secondary" className="bg-muted text-muted-foreground">
                  Sin stock
                </Badge>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {images.map((img, i) => (
                <button
                  key={img.id}
                  onClick={() => setActiveImage(i)}
                  className={`relative h-20 w-16 shrink-0 overflow-hidden rounded-lg border transition-colors ${
                    i === activeImage ? "border-primary" : "border-border hover:border-primary/50"
                  }`}
                >
                  <Image
                    src={img.url}
                    alt={img.altText ?? product.name}
                    fill
                    className="object-cover"
                    sizes="64px"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-5">
          {product.categoryName && (
            <Badge
              variant="outline"
              className="w-fit border-primary/30 text-primary text-[10px] uppercase tracking-wider"
            >
              {product.categoryName}
            </Badge>
          )}

          <div>
            <h1 className="font-heading text-3xl font-semibold text-foreground sm:text-4xl">
              {product.name}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <StarRating value={Number(product.averageRating ?? 0)} />
              <span className="text-sm text-muted-foreground">
                {product.reviewCount > 0
                  ? `${Number(product.averageRating).toFixed(1)} · ${product.reviewCount} ${
                      product.reviewCount === 1 ? "reseña" : "reseñas"
                    }`
                  : "Sin reseñas todavía"}
              </span>
            </div>
          </div>

          <p className="font-heading text-4xl font-semibold text-primary">
            {formatCurrency(Number(product.price))}
          </p>

          {product.description && (
            <p className="text-sm leading-relaxed text-muted-foreground">{product.description}</p>
          )}

          {isLowStock && (
            <p className="flex items-center gap-1.5 text-sm text-amber-400">
              <AlertCircle className="h-4 w-4" />
              Últimas {product.stock} unidades disponibles
            </p>
          )}

          {/* Quantity + add to cart */}
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-lg border border-border">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || isOutOfStock}
                className="flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
                aria-label="Restar unidad"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-medium text-foreground">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                disabled={quantity >= product.stock || isOutOfStock}
                className="flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors hover:text-primary disabled:opacity-40"
                aria-label="Sumar unidad"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              size="lg"
              disabled={isOutOfStock || isAdding}
              onClick={handleAddToCart}
              className="flex-1 gap-2 uppercase tracking-wide"
            >
              <ShoppingCart className="h-4 w-4" />
              {isAdding ? "Agregando..." : isOutOfStock ? "Sin stock" : "Agregar al carrito"}
            </Button>
          </div>

          <Separator className="my-2" />

          {/* Wine details */}
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            {details
              .filter((d) => d.value)
              .map((d) => (
                <div key={d.label} className="flex items-baseline justify-between gap-2 border-b border-border/40 pb-2">
                  <dt className="text-xs uppercase tracking-wider text-muted-foreground">
                    {d.label}
                  </dt>
                  <dd className="text-sm font-medium text-foreground">{d.value}</dd>
                </div>
              ))}
          </dl>
        </div>
      </div>

      {/* Reviews */}
      <div className="mt-16">
        <ReviewSection productId={product.id} />
      </div>
    </div>
  )
}
