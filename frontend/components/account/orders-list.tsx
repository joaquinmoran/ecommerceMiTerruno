"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { Pagination } from "@/components/shared/pagination"
import { OrderStatusBadge } from "@/components/shared/order-status-badge"
import { useOrders } from "@/lib/hooks/use-orders"
import { formatCurrency, formatShortDate } from "@/lib/utils/format"

export function OrdersList() {
  const router = useRouter()
  const [page, setPage] = useState(1)
  const { data, isPending } = useOrders({ page, limit: 10 })

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const orders = data?.data ?? []
  const meta = data?.meta

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-heading text-3xl font-semibold text-foreground">Mis pedidos</h1>

      {orders.length === 0 ? (
        <EmptyState
          message="Todavía no hiciste pedidos"
          description="Cuando hagas tu primera compra, va a aparecer acá."
          action={
            <Button variant="outline" onClick={() => router.push("/products")}>
              Ver catálogo
            </Button>
          }
        />
      ) : (
        <>
          <ul className="space-y-3">
            {orders.map((order) => (
              <li key={order.id}>
                <Link
                  href={`/account/orders/${order.id}`}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-3">
                      <p className="text-sm font-medium text-foreground">
                        Pedido{" "}
                        <span className="font-mono text-xs text-muted-foreground">
                          #{order.id.slice(0, 8)}
                        </span>
                      </p>
                      <OrderStatusBadge status={order.status} />
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatShortDate(order.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <p className="font-heading text-lg font-semibold text-primary">
                      {formatCurrency(Number(order.total))}
                    </p>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {meta && meta.totalPages > 1 && (
            <Pagination meta={meta} page={page} onPageChange={setPage} />
          )}
        </>
      )}
    </div>
  )
}
