import type { Metadata } from "next"
import { DiscountsView } from "@/components/admin/discounts-view"

export const metadata: Metadata = {
  title: "Cupones — Admin",
}

export default function AdminDiscountsPage() {
  return <DiscountsView />
}
