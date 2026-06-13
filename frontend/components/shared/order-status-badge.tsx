import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { ORDER_STATUS_LABELS, type OrderStatus } from "@/types/order"

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "border-amber-500/40 bg-amber-500/10 text-amber-500",
  confirmed: "border-sky-500/40 bg-sky-500/10 text-sky-500",
  processing: "border-violet-500/40 bg-violet-500/10 text-violet-400",
  shipped: "border-blue-500/40 bg-blue-500/10 text-blue-400",
  delivered: "border-emerald-500/40 bg-emerald-500/10 text-emerald-500",
  cancelled: "border-border bg-muted text-muted-foreground",
  refunded: "border-rose-500/40 bg-rose-500/10 text-rose-400",
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant="outline" className={cn("text-[11px]", STATUS_STYLES[status])}>
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  )
}
