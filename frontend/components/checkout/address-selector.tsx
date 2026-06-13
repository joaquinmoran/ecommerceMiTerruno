"use client"

import { useState } from "react"
import { MapPin, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { AddressForm } from "@/components/shared/address-form"
import { cn } from "@/lib/utils"
import type { Address } from "@/types/address"

interface AddressSelectorProps {
  addresses: Address[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function formatAddress(a: Address): string {
  return [a.street, a.city, a.state, a.zipCode, a.country].filter(Boolean).join(", ")
}

export function AddressSelector({ addresses, selectedId, onSelect }: AddressSelectorProps) {
  const [isCreating, setIsCreating] = useState(false)

  return (
    <div className="space-y-3">
      {addresses.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No tenés direcciones guardadas. Agregá una para continuar.
        </p>
      )}

      <div className="space-y-2">
        {addresses.map((address) => (
          <button
            key={address.id}
            type="button"
            onClick={() => onSelect(address.id)}
            className={cn(
              "flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors",
              selectedId === address.id
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50"
            )}
          >
            <MapPin
              className={cn(
                "mt-0.5 h-4 w-4 shrink-0",
                selectedId === address.id ? "text-primary" : "text-muted-foreground"
              )}
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">
                {address.label ?? "Dirección"}
                {address.isDefault && (
                  <span className="ml-2 text-[10px] uppercase tracking-wider text-primary">
                    Predeterminada
                  </span>
                )}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {formatAddress(address)}
              </p>
            </div>
          </button>
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setIsCreating(true)}
        className="gap-1.5"
      >
        <Plus className="h-3.5 w-3.5" />
        Nueva dirección
      </Button>

      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva dirección</DialogTitle>
          </DialogHeader>
          <AddressForm
            onSaved={(saved) => {
              setIsCreating(false)
              onSelect(saved.id)
            }}
            onCancel={() => setIsCreating(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
