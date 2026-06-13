"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, MapPin } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { OrderStatusBadge } from "@/components/shared/order-status-badge"
import { useOrder, useCancelOrder } from "@/lib/hooks/use-orders"
import { formatCurrency, formatDate } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { CANCELLABLE_STATUSES } from "@/types/order"

export function OrderDetail({ id }: { id: string }) {
  const router = useRouter()
  const { data: order, isPending, isError } = useOrder(id)
  const { mutate: cancelOrder, isPending: isCancelling } = useCancelOrder()

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (isError || !order) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <EmptyState
          message="No encontramos este pedido"
          action={
            <Button variant="outline" onClick={() => router.push("/account/orders")}>
              Volver a mis pedidos
            </Button>
          }
        />
      </div>
    )
  }

  const canCancel = CANCELLABLE_STATUSES.includes(order.status)

  const handleCancel = () => {
    if (!window.confirm("¿Seguro que querés cancelar este pedido?")) return
    cancelOrder(order.id, {
      onSuccess: () => toast.success("Pedido cancelado"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link
        href="/account/orders"
        className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Mis pedidos
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold text-foreground">
            Pedido <span className="font-mono text-lg text-muted-foreground">#{order.id.slice(0, 8)}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{formatDate(order.createdAt)}</p>
        </div>
        <div className="flex items-center gap-3">
          <OrderStatusBadge status={order.status} />
          {canCancel && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={isCancelling}
              className="border-destructive/40 text-destructive hover:bg-destructive/10"
            >
              {isCancelling ? "Cancelando..." : "Cancelar pedido"}
            </Button>
          )}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* Items */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-heading text-lg font-medium text-foreground">Productos</h2>
          <ul className="mt-4 divide-y divide-border">
            {(order.items ?? []).map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <Link
                    href={`/products/${item.productId}`}
                    className="text-sm font-medium text-foreground transition-colors hover:text-primary"
                  >
                    {item.productName}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {item.quantity} × {formatCurrency(Number(item.unitPrice))}
                  </p>
                </div>
                <p className="text-sm font-semibold text-foreground">
                  {formatCurrency(Number(item.subtotal))}
                </p>
              </li>
            ))}
          </ul>

          {order.notes && (
            <>
              <Separator className="my-4" />
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Notas</p>
              <p className="mt-1 text-sm text-muted-foreground">{order.notes}</p>
            </>
          )}
        </div>

        {/* Summary + address */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="font-heading text-lg font-medium text-foreground">Resumen</h2>
            <div className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>{formatCurrency(Number(order.subtotal))}</span>
              </div>
              {Number(order.discountAmount) > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span>Descuento</span>
                  <span>-{formatCurrency(Number(order.discountAmount))}</span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>Envío</span>
                <span>
                  {Number(order.shippingCost) === 0
                    ? "Gratis"
                    : formatCurrency(Number(order.shippingCost))}
                </span>
              </div>
            </div>
            <Separator className="my-3" />
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="font-heading text-xl font-semibold text-primary">
                {formatCurrency(Number(order.total))}
              </span>
            </div>
          </div>

          {order.shippingAddress && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h2 className="flex items-center gap-2 font-heading text-lg font-medium text-foreground">
                <MapPin className="h-4 w-4 text-primary" />
                Envío
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {[
                  order.shippingAddress.street,
                  order.shippingAddress.city,
                  order.shippingAddress.state,
                  order.shippingAddress.zipCode,
                  order.shippingAddress.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
