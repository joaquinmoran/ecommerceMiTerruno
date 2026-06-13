"use client"

import { X, SlidersHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useCategories } from "@/lib/hooks/use-categories"

interface FilterState {
  categoryId: string | undefined
  minPrice: string
  maxPrice: string
}

interface ProductFiltersProps {
  filters: FilterState
  onFilterChange: (key: keyof FilterState, value: string | undefined) => void
  onClear: () => void
  hasActiveFilters: boolean
}

export function ProductFilters({
  filters,
  onFilterChange,
  onClear,
  hasActiveFilters,
}: ProductFiltersProps) {
  const { data: categories, isPending } = useCategories()

  return (
    <aside className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Filtros
        </div>
        {hasActiveFilters && (
          <button
            onClick={onClear}
            className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            <X className="h-3 w-3" />
            Limpiar
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Varietal / Tipo
        </p>
        {isPending ? (
          <div className="space-y-2">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-8 rounded-md bg-muted/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <button
              onClick={() => onFilterChange("categoryId", undefined)}
              className={cn(
                "rounded-md px-3 py-1.5 text-left text-sm transition-colors",
                filters.categoryId === undefined
                  ? "bg-primary/15 text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              Todos los vinos
            </button>
            {categories?.map((cat) => (
              <button
                key={cat.id}
                onClick={() =>
                  onFilterChange(
                    "categoryId",
                    filters.categoryId === cat.id ? undefined : cat.id
                  )
                }
                className={cn(
                  "rounded-md px-3 py-1.5 text-left text-sm transition-colors",
                  filters.categoryId === cat.id
                    ? "bg-primary/15 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Price range */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Rango de precio (ARS)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-[11px] text-muted-foreground">Mínimo</label>
            <Input
              type="number"
              placeholder="$0"
              value={filters.minPrice}
              onChange={(e) => onFilterChange("minPrice", e.target.value)}
              className="bg-input border-border text-sm focus:border-primary"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] text-muted-foreground">Máximo</label>
            <Input
              type="number"
              placeholder="Sin límite"
              value={filters.maxPrice}
              onChange={(e) => onFilterChange("maxPrice", e.target.value)}
              className="bg-input border-border text-sm focus:border-primary"
            />
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Apply button (mobile feel) */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          size="sm"
          onClick={onClear}
          className="w-full border-border text-muted-foreground hover:border-primary hover:text-primary"
        >
          <X className="mr-2 h-3.5 w-3.5" />
          Limpiar filtros
        </Button>
      )}
    </aside>
  )
}
