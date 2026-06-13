"use client"

import { useState } from "react"
import { useForm, type Resolver } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import {
  useDiscounts,
  useCreateDiscount,
  useUpdateDiscount,
  useDeleteDiscount,
} from "@/lib/hooks/use-discounts"
import { discountSchema, type DiscountFormValues } from "@/lib/validations/discount.schema"
import { formatCurrency, formatShortDate } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import { cn } from "@/lib/utils"
import type { Discount } from "@/types/discount"

function DiscountForm({ onDone }: { onDone: () => void }) {
  const { mutate: createDiscount, isPending } = useCreateDiscount()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DiscountFormValues>({
    resolver: zodResolver(discountSchema) as Resolver<DiscountFormValues>,
    defaultValues: { type: "percentage", isActive: true },
  })

  const type = watch("type")

  const onSubmit = (data: DiscountFormValues) => {
    createDiscount(
      {
        code: data.code,
        description: data.description || undefined,
        type: data.type,
        value: data.value,
        minOrderAmount: data.minOrderAmount,
        maxUses: data.maxUses,
        validFrom: new Date(data.validFrom).toISOString(),
        validUntil: new Date(data.validUntil).toISOString(),
        isActive: data.isActive,
      },
      {
        onSuccess: () => {
          toast.success("Cupón creado")
          onDone()
        },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="code">
            Código <span className="text-destructive">*</span>
          </Label>
          <Input
            id="code"
            placeholder="VERANO20"
            className={cn("mt-1 uppercase", errors.code && "border-destructive")}
            {...register("code")}
          />
          {errors.code && <p className="mt-1 text-xs text-destructive">{errors.code.message}</p>}
        </div>
        <div>
          <Label htmlFor="type">Tipo</Label>
          <Select
            value={type}
            onValueChange={(v) => v && setValue("type", v as "percentage" | "fixed")}
          >
            <SelectTrigger id="type" className="mt-1 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percentage">Porcentaje (%)</SelectItem>
              <SelectItem value="fixed">Monto fijo ($)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="description">Descripción</Label>
        <Input
          id="description"
          placeholder="Descripción interna (opcional)"
          className="mt-1"
          {...register("description")}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div>
          <Label htmlFor="value">
            {type === "percentage" ? "Porcentaje" : "Monto"}{" "}
            <span className="text-destructive">*</span>
          </Label>
          <Input
            id="value"
            type="number"
            step="0.01"
            min="0"
            placeholder={type === "percentage" ? "10" : "500"}
            className={cn("mt-1", errors.value && "border-destructive")}
            {...register("value")}
          />
          {errors.value && <p className="mt-1 text-xs text-destructive">{errors.value.message}</p>}
        </div>
        <div>
          <Label htmlFor="minOrderAmount">Compra mínima</Label>
          <Input
            id="minOrderAmount"
            type="number"
            min="0"
            placeholder="0"
            className="mt-1"
            {...register("minOrderAmount")}
          />
        </div>
        <div>
          <Label htmlFor="maxUses">Usos máximos</Label>
          <Input
            id="maxUses"
            type="number"
            min="1"
            placeholder="Ilimitado"
            className="mt-1"
            {...register("maxUses")}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="validFrom">
            Válido desde <span className="text-destructive">*</span>
          </Label>
          <Input
            id="validFrom"
            type="date"
            className={cn("mt-1", errors.validFrom && "border-destructive")}
            {...register("validFrom")}
          />
          {errors.validFrom && (
            <p className="mt-1 text-xs text-destructive">{errors.validFrom.message}</p>
          )}
        </div>
        <div>
          <Label htmlFor="validUntil">
            Válido hasta <span className="text-destructive">*</span>
          </Label>
          <Input
            id="validUntil"
            type="date"
            className={cn("mt-1", errors.validUntil && "border-destructive")}
            {...register("validUntil")}
          />
          {errors.validUntil && (
            <p className="mt-1 text-xs text-destructive">{errors.validUntil.message}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Creando..." : "Crear cupón"}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onDone}>
          Cancelar
        </Button>
      </div>
    </form>
  )
}

export function DiscountsView() {
  const { data, isPending } = useDiscounts()
  const { mutate: updateDiscount } = useUpdateDiscount()
  const { mutate: deleteDiscount } = useDeleteDiscount()
  const [isCreating, setIsCreating] = useState(false)

  const discounts = data?.data ?? []

  const handleToggleActive = (discount: Discount) => {
    updateDiscount(
      { id: discount.id, isActive: !discount.isActive },
      {
        onSuccess: () =>
          toast.success(`Cupón ${discount.isActive ? "desactivado" : "activado"}`),
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  const handleDelete = (discount: Discount) => {
    if (!window.confirm(`¿Eliminar el cupón ${discount.code}?`)) return
    deleteDiscount(discount.id, {
      onSuccess: () => toast.success("Cupón eliminado"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-foreground">Cupones de descuento</h1>
        <Button size="sm" onClick={() => setIsCreating(true)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" />
          Nuevo cupón
        </Button>
      </div>

      {isPending ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : discounts.length === 0 ? (
        <EmptyState
          message="No hay cupones"
          description="Creá cupones para ofrecer descuentos a tus clientes."
        />
      ) : (
        <div className="rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Descuento</TableHead>
                <TableHead>Vigencia</TableHead>
                <TableHead>Usos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-20 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {discounts.map((discount) => (
                <TableRow key={discount.id}>
                  <TableCell>
                    <p className="font-mono font-medium text-foreground">{discount.code}</p>
                    {discount.description && (
                      <p className="text-xs text-muted-foreground">{discount.description}</p>
                    )}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">
                      {discount.type === "percentage"
                        ? `${Number(discount.value)}%`
                        : formatCurrency(Number(discount.value))}
                    </p>
                    {Number(discount.minOrderAmount) > 0 && (
                      <p className="text-xs text-muted-foreground">
                        Mín. {formatCurrency(Number(discount.minOrderAmount))}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatShortDate(discount.validFrom)} — {formatShortDate(discount.validUntil)}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {discount.usesCount}
                    {discount.maxUses ? ` / ${discount.maxUses}` : ""}
                  </TableCell>
                  <TableCell>
                    <button onClick={() => handleToggleActive(discount)} title="Cambiar estado">
                      <Badge
                        variant="outline"
                        className={
                          discount.isActive
                            ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                            : "border-border bg-muted text-muted-foreground"
                        }
                      >
                        {discount.isActive ? "Activo" : "Inactivo"}
                      </Badge>
                    </button>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <button
                        onClick={() => handleDelete(discount)}
                        className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Eliminar cupón"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Nuevo cupón</DialogTitle>
          </DialogHeader>
          <DiscountForm onDone={() => setIsCreating(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}
