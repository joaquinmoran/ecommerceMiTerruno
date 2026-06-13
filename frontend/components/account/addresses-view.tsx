"use client"

import { useState } from "react"
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { EmptyState } from "@/components/shared/empty-state"
import { AddressForm } from "@/components/shared/address-form"
import {
  useAddresses,
  useDeleteAddress,
  useSetDefaultAddress,
} from "@/lib/hooks/use-addresses"
import { handleApiError } from "@/lib/utils/errors"
import type { Address } from "@/types/address"

export function AddressesView() {
  const { data: addresses, isPending } = useAddresses()
  const { mutate: deleteAddress } = useDeleteAddress()
  const { mutate: setDefault } = useSetDefaultAddress()

  const [editing, setEditing] = useState<Address | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  if (isPending) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  const handleDelete = (address: Address) => {
    if (!window.confirm(`¿Eliminar la dirección "${address.label ?? address.street}"?`)) return
    deleteAddress(address.id, {
      onSuccess: () => toast.success("Dirección eliminada"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  const handleSetDefault = (address: Address) => {
    setDefault(address.id, {
      onSuccess: () => toast.success("Dirección predeterminada actualizada"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-heading text-3xl font-semibold text-foreground">Mis direcciones</h1>
        <Button size="sm" onClick={() => setIsCreating(true)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" />
          Nueva dirección
        </Button>
      </div>

      {!addresses?.length ? (
        <EmptyState
          message="No tenés direcciones guardadas"
          description="Agregá una dirección para agilizar tus compras."
          action={
            <Button variant="outline" onClick={() => setIsCreating(true)}>
              Agregar dirección
            </Button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {addresses.map((address) => (
            <li
              key={address.id}
              className="flex items-start justify-between gap-4 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-foreground">
                      {address.label ?? "Dirección"}
                    </p>
                    {address.isDefault && (
                      <Badge
                        variant="outline"
                        className="border-primary/30 text-[10px] uppercase tracking-wider text-primary"
                      >
                        Predeterminada
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {[address.street, address.city, address.state, address.zipCode, address.country]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {!address.isDefault && (
                  <button
                    onClick={() => handleSetDefault(address)}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                    aria-label="Marcar como predeterminada"
                    title="Marcar como predeterminada"
                  >
                    <Star className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => setEditing(address)}
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                  aria-label="Editar dirección"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(address)}
                  className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Eliminar dirección"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* Create dialog */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva dirección</DialogTitle>
          </DialogHeader>
          <AddressForm
            onSaved={() => setIsCreating(false)}
            onCancel={() => setIsCreating(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit dialog */}
      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar dirección</DialogTitle>
          </DialogHeader>
          {editing && (
            <AddressForm
              address={editing}
              onSaved={() => setEditing(null)}
              onCancel={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
