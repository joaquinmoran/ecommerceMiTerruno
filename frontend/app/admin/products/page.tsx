import type { Metadata } from "next"
import { ProductsTable } from "@/components/admin/products-table"

export const metadata: Metadata = {
  title: "Productos — Admin",
}

export default function AdminProductsPage() {
  return <ProductsTable />
}
