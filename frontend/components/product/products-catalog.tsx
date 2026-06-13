"use client"

import { useCallback, useEffect, useState } from "react"
import { useSearchParams, useRouter, usePathname } from "next/navigation"
import { Search, X } from "lucide-react"
import { Input } from "@/components/ui/input"
import { ProductCard } from "./product-card"
import { ProductFilters } from "./product-filters"
import { Pagination } from "@/components/shared/pagination"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { useProducts } from "@/lib/hooks/use-products"
import { Button } from "@/components/ui/button"

const LIMIT = 12

interface FilterState {
  categoryId: string | undefined
  minPrice: string
  maxPrice: string
}

export function ProductsCatalog() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  // Read URL state
  const search = searchParams.get("search") ?? ""
  const categoryId = searchParams.get("categoryId") ?? undefined
  const page = Number(searchParams.get("page") ?? "1")
  const minPrice = searchParams.get("minPrice") ?? ""
  const maxPrice = searchParams.get("maxPrice") ?? ""

  const filters: FilterState = { categoryId, minPrice, maxPrice }

  // Local input value (debounced)
  const [searchInput, setSearchInput] = useState(search)

  // Sync URL → local input when URL changes externally
  useEffect(() => {
    setSearchInput(search)
  }, [search])

  // Debounce search → URL
  useEffect(() => {
    const timer = setTimeout(() => {
      updateParams({ search: searchInput || null, page: "1" })
    }, 400)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput])

  const updateParams = useCallback(
    (updates: Record<string, string | null>) => {
      const params = new URLSearchParams(searchParams.toString())
      Object.entries(updates).forEach(([key, value]) => {
        if (value === null || value === "") params.delete(key)
        else params.set(key, value)
      })
      router.push(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [searchParams, router, pathname]
  )

  const handleFilterChange = useCallback(
    (key: keyof FilterState, value: string | undefined) => {
      updateParams({
        [key]: value ?? null,
        page: "1",
      })
    },
    [updateParams]
  )

  const handleClearFilters = useCallback(() => {
    setSearchInput("")
    router.push(pathname, { scroll: false })
  }, [router, pathname])

  const hasActiveFilters =
    !!search || categoryId !== undefined || !!minPrice || !!maxPrice

  // Fetch products
  const { data, isPending, isError } = useProducts({
    page,
    limit: LIMIT,
    search: search || undefined,
    categoryId,
    minPrice: minPrice ? Number(minPrice) : undefined,
    maxPrice: maxPrice ? Number(maxPrice) : undefined,
  })

  const products = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      {/* Page header */}
      <div className="mb-10 border-b border-border pb-8">
        <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-primary">
          Distribuidora Río Cuarto
        </p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Nuestros Vinos
        </h1>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Vinos seleccionados de Bodega Mi Terruño para toda la región.
        </p>
      </div>

      {/* Search bar */}
      <div className="mb-8">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Buscar por nombre, varietal, región..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="h-11 bg-input border-border pl-10 pr-10 text-sm placeholder:text-muted-foreground/60 focus:border-primary"
          />
          {searchInput && (
            <button
              onClick={() => setSearchInput("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Layout: sidebar + grid */}
      <div className="flex gap-8">
        {/* Filters sidebar */}
        <div className="hidden w-52 shrink-0 lg:block">
          <div className="sticky top-24 rounded-xl border border-border bg-card p-5">
            <ProductFilters
              filters={filters}
              onFilterChange={handleFilterChange}
              onClear={handleClearFilters}
              hasActiveFilters={hasActiveFilters}
            />
          </div>
        </div>

        {/* Products area */}
        <div className="flex-1 min-w-0">
          {/* Results count */}
          {!isPending && meta && (
            <p className="mb-4 text-sm text-muted-foreground">
              {meta.total === 0 ? (
                "Sin resultados"
              ) : (
                <>
                  <span className="font-medium text-foreground">{meta.total}</span> vinos encontrados
                  {hasActiveFilters && (
                    <button
                      onClick={handleClearFilters}
                      className="ml-2 text-primary underline-offset-2 hover:underline text-xs"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </>
              )}
            </p>
          )}

          {/* States */}
          {isPending && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
              {[...Array(LIMIT)].map((_, i) => (
                <div key={i} className="aspect-[3/5] rounded-xl bg-card border border-border animate-pulse" />
              ))}
            </div>
          )}

          {isError && (
            <EmptyState
              message="No se pudo cargar el catálogo"
              description="Verificá tu conexión o intentá de nuevo."
              action={
                <Button variant="outline" onClick={() => router.refresh()} className="border-border hover:border-primary">
                  Reintentar
                </Button>
              }
            />
          )}

          {!isPending && !isError && products.length === 0 && (
            <EmptyState
              message="No encontramos vinos con esos filtros"
              description="Probá con otra búsqueda o limpiá los filtros."
              action={
                <Button
                  variant="outline"
                  onClick={handleClearFilters}
                  className="border-border hover:border-primary hover:text-primary"
                >
                  Ver todos los vinos
                </Button>
              }
            />
          )}

          {!isPending && !isError && products.length > 0 && (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {meta && meta.totalPages > 1 && (
                <Pagination
                  meta={meta}
                  page={page}
                  onPageChange={(p) => updateParams({ page: String(p) })}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
