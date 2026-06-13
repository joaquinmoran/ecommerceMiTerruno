import type { Metadata } from "next"
import { EditProductView } from "@/components/admin/edit-product-view"

export const metadata: Metadata = {
  title: "Editar vino — Admin",
}

export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <EditProductView id={id} />
}
