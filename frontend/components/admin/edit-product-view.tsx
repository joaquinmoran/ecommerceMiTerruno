"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { ProductForm } from "./product-form"
import { useProduct } from "@/lib/hooks/use-products"

export function EditProductView({ id }: { id: string }) {
  const router = useRouter()
  const { data: product, isPending, isError } = useProduct(id)

  if (isPending) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (isError || !product) {
    return (
      <EmptyState
        message="No encontramos este producto"
        action={
          <Button variant="outline" onClick={() => router.push("/admin/products")}>
            Volver a productos
          </Button>
        }
      />
    )
  }

  return <ProductForm product={product} />
}
