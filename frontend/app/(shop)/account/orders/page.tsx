import type { Metadata } from "next"
import { OrdersList } from "@/components/account/orders-list"

export const metadata: Metadata = {
  title: "Mis pedidos",
}

export default function OrdersPage() {
  return <OrdersList />
}
