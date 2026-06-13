import { Wine } from "lucide-react"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  message?: string
  description?: string
  action?: React.ReactNode
  className?: string
}

export function EmptyState({
  message = "No hay resultados.",
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-4 py-20 text-center", className)}>
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Wine className="h-7 w-7 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="font-heading text-lg font-semibold text-foreground">{message}</p>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
