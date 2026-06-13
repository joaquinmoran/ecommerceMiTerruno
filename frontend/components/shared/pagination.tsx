"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { PaginationMeta } from "@/types/api"

interface PaginationProps {
  meta: PaginationMeta
  page: number
  onPageChange: (page: number) => void
}

export function Pagination({ meta, page, onPageChange }: PaginationProps) {
  const from = Math.min((page - 1) * meta.limit + 1, meta.total)
  const to = Math.min(page * meta.limit, meta.total)

  return (
    <div className="flex items-center justify-between py-6">
      <p className="text-sm text-muted-foreground">
        Mostrando{" "}
        <span className="font-medium text-foreground">{from}–{to}</span>{" "}
        de{" "}
        <span className="font-medium text-foreground">{meta.total}</span> resultados
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="border-border hover:border-primary hover:text-primary"
        >
          <ChevronLeft className="h-4 w-4" />
          Anterior
        </Button>
        <span className="text-sm text-muted-foreground">
          {page} / {meta.totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= meta.totalPages}
          className="border-border hover:border-primary hover:text-primary"
        >
          Siguiente
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
