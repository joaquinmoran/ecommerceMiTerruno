"use client"

import Link from "next/link"
import { useProducts } from "@/lib/hooks/use-products"
import { ProductCard } from "@/components/product/product-card"

export function FeaturedProducts() {
  const { data, isPending } = useProducts({ page: 1, limit: 4 })
  const products = data?.data ?? []

  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
        {/* Header */}
        <div className="mb-12 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-3 text-[10px] font-medium uppercase tracking-[.22em] text-muted-foreground">
              Nuestros vinos
            </p>
            <h2
              className="text-4xl font-light leading-tight text-foreground sm:text-5xl"
              style={{ fontFamily: "var(--font-cormorant, Georgia, serif)" }}
            >
              Reflejando el{" "}
              <em className="font-normal italic text-primary">carácter</em>
              <br />
              de nuestros viñedos
            </h2>
          </div>
          <Link
            href="/products"
            className="inline-flex shrink-0 items-center border border-border px-6 py-2.5 text-[10px] font-medium uppercase tracking-[.15em] text-muted-foreground transition-all hover:border-foreground hover:text-foreground"
          >
            Ver catálogo →
          </Link>
        </div>

        {/* Grid */}
        {isPending ? (
          <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="aspect-[3/4] animate-pulse bg-card" />
            ))}
          </div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
