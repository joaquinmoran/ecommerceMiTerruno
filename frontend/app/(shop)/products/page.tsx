import type { Metadata } from "next"
import { Suspense } from "react"
import { ProductsCatalog } from "@/components/product/products-catalog"
import { LoadingSpinner } from "@/components/shared/loading-spinner"

export const metadata: Metadata = {
  title: "Vinos",
  description: "Explorá el catálogo completo de vinos de Bodega Mi Terruño disponibles en Río Cuarto.",
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-32">
          <LoadingSpinner size="lg" />
        </div>
      }
    >
      <ProductsCatalog />
    </Suspense>
  )
}
