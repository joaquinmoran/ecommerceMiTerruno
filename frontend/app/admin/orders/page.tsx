import type { Metadata } from "next"
import { AdminOrdersTable } from "@/components/admin/orders-table"

export const metadata: Metadata = {
  title: "Pedidos — Admin",
}

export default function AdminOrdersPage() {
  return <AdminOrdersTable />
}
