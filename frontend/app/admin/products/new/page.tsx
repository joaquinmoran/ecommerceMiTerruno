import type { Metadata } from "next"
import { ProductForm } from "@/components/admin/product-form"

export const metadata: Metadata = {
  title: "Nuevo vino",
}

export default function NewProductPage() {
  return <ProductForm />
}
