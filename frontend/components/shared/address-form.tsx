"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useCreateAddress, useUpdateAddress } from "@/lib/hooks/use-addresses"
import { addressSchema, type AddressFormValues } from "@/lib/validations/address.schema"
import { handleApiError } from "@/lib/utils/errors"
import { cn } from "@/lib/utils"
import type { Address } from "@/types/address"

interface AddressFormProps {
  address?: Address
  onSaved?: (address: Address) => void
  onCancel?: () => void
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

export function AddressForm({ address, onSaved, onCancel }: AddressFormProps) {
  const { mutate: createAddress, isPending: isCreating } = useCreateAddress()
  const { mutate: updateAddress, isPending: isUpdating } = useUpdateAddress()
  const isEdit = !!address
  const isPending = isCreating || isUpdating

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AddressFormValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: address
      ? {
          label: address.label ?? "",
          street: address.street,
          city: address.city,
          state: address.state ?? "",
          country: address.country,
          zipCode: address.zipCode ?? "",
        }
      : { country: "Argentina" },
  })

  const onSubmit = (data: AddressFormValues) => {
    const body = {
      ...data,
      label: data.label || undefined,
      state: data.state || undefined,
      zipCode: data.zipCode || undefined,
    }
    const callbacks = {
      onSuccess: (saved: Address) => {
        toast.success(isEdit ? "Dirección actualizada" : "Dirección guardada")
        onSaved?.(saved)
      },
      onError: (err: unknown) => toast.error(handleApiError(err)),
    }
    if (isEdit) updateAddress({ id: address.id, ...body }, callbacks)
    else createAddress(body, callbacks)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="label">Etiqueta</Label>
          <Input
            id="label"
            placeholder="Casa, Trabajo..."
            className="mt-1"
            {...register("label")}
          />
          <FieldError message={errors.label?.message} />
        </div>
        <div>
          <Label htmlFor="zipCode">Código postal</Label>
          <Input id="zipCode" placeholder="5800" className="mt-1" {...register("zipCode")} />
          <FieldError message={errors.zipCode?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="street">
          Calle y número <span className="text-destructive">*</span>
        </Label>
        <Input
          id="street"
          placeholder="Av. España 1234"
          className={cn("mt-1", errors.street && "border-destructive")}
          {...register("street")}
        />
        <FieldError message={errors.street?.message} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="city">
            Ciudad <span className="text-destructive">*</span>
          </Label>
          <Input
            id="city"
            placeholder="Río Cuarto"
            className={cn("mt-1", errors.city && "border-destructive")}
            {...register("city")}
          />
          <FieldError message={errors.city?.message} />
        </div>
        <div>
          <Label htmlFor="state">Provincia</Label>
          <Input id="state" placeholder="Córdoba" className="mt-1" {...register("state")} />
          <FieldError message={errors.state?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="country">
          País <span className="text-destructive">*</span>
        </Label>
        <Input
          id="country"
          className={cn("mt-1", errors.country && "border-destructive")}
          {...register("country")}
        />
        <FieldError message={errors.country?.message} />
      </div>

      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" disabled={isPending} size="sm">
          {isPending ? "Guardando..." : isEdit ? "Guardar cambios" : "Guardar dirección"}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  )
}
