"use client"

import { useState } from "react"
import { toast } from "sonner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { Pagination } from "@/components/shared/pagination"
import { OrderStatusBadge } from "@/components/shared/order-status-badge"
import { useOrders, useUpdateOrderStatus } from "@/lib/hooks/use-orders"
import { formatCurrency, formatShortDate } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TRANSITIONS,
  type Order,
  type OrderStatus,
} from "@/types/order"

const ALL_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]

function StatusChanger({ order }: { order: Order }) {
  const { mutate: updateStatus, isPending } = useUpdateOrderStatus()
  const nextStatuses = ORDER_STATUS_TRANSITIONS[order.status]

  if (nextStatuses.length === 0) {
    return <span className="text-xs text-muted-foreground">Sin acciones</span>
  }

  return (
    <Select
      value={null}
      onValueChange={(value) => {
        if (!value) return
        updateStatus(
          { id: order.id, status: value as OrderStatus },
          {
            onSuccess: () =>
              toast.success(`Pedido actualizado a "${ORDER_STATUS_LABELS[value as OrderStatus]}"`),
            onError: (err) => toast.error(handleApiError(err)),
          }
        )
      }}
      disabled={isPending}
    >
      <SelectTrigger className="h-8 w-40 text-xs">
        <SelectValue placeholder="Cambiar estado..." />
      </SelectTrigger>
      <SelectContent>
        {nextStatuses.map((status) => (
          <SelectItem key={status} value={status}>
            {ORDER_STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function AdminOrdersTable() {
  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "all">("all")

  const { data, isPending } = useOrders({
    page,
    limit: 20,
    status: statusFilter === "all" ? undefined : statusFilter,
  })

  const orders = data?.data ?? []
  const meta = data?.meta

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-foreground">Pedidos</h1>

        <Select
          value={statusFilter}
          onValueChange={(v) => {
            if (v) {
              setStatusFilter(v as OrderStatus | "all")
              setPage(1)
            }
          }}
        >
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {ALL_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {ORDER_STATUS_LABELS[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isPending ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : orders.length === 0 ? (
        <EmptyState
          message="No hay pedidos"
          description={
            statusFilter === "all"
              ? "Cuando los clientes compren, los pedidos aparecen acá."
              : "No hay pedidos con este estado."
          }
        />
      ) : (
        <>
          <div className="rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Pedido</TableHead>
                  <TableHead>Fecha</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-44">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      #{order.id.slice(0, 8)}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatShortDate(order.createdAt)}
                    </TableCell>
                    <TableCell>
                      <OrderStatusBadge status={order.status} />
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(Number(order.total))}
                    </TableCell>
                    <TableCell>
                      <StatusChanger order={order} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {meta && meta.totalPages > 1 && (
            <Pagination meta={meta} page={page} onPageChange={setPage} />
          )}
        </>
      )}
    </div>
  )
}
