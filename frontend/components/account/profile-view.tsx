"use client"

import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LoadingSpinner } from "@/components/shared/loading-spinner"
import { useMe, useUpdateMe, useChangePassword } from "@/lib/hooks/use-users"
import {
  profileSchema,
  changePasswordSchema,
  type ProfileFormValues,
  type ChangePasswordFormValues,
} from "@/lib/validations/user.schema"
import { handleApiError } from "@/lib/utils/errors"
import { cn } from "@/lib/utils"
import type { User } from "@/types/user"

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="mt-1 text-xs text-destructive">{message}</p>
}

function ProfileForm({ user }: { user: User }) {
  const { mutate: updateMe, isPending } = useUpdateMe()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? "",
    },
  })

  useEffect(() => {
    reset({ firstName: user.firstName, lastName: user.lastName, phone: user.phone ?? "" })
  }, [user, reset])

  const onSubmit = (data: ProfileFormValues) => {
    updateMe(
      { ...data, phone: data.phone || null },
      {
        onSuccess: () => toast.success("Perfil actualizado"),
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <h2 className="font-heading text-lg font-medium text-foreground">Datos personales</h2>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="firstName">Nombre</Label>
          <Input
            id="firstName"
            className={cn("mt-1", errors.firstName && "border-destructive")}
            {...register("firstName")}
          />
          <FieldError message={errors.firstName?.message} />
        </div>
        <div>
          <Label htmlFor="lastName">Apellido</Label>
          <Input
            id="lastName"
            className={cn("mt-1", errors.lastName && "border-destructive")}
            {...register("lastName")}
          />
          <FieldError message={errors.lastName?.message} />
        </div>
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={user.email} disabled className="mt-1 opacity-60" />
        <p className="mt-1 text-xs text-muted-foreground">El email no se puede modificar.</p>
      </div>

      <div>
        <Label htmlFor="phone">Teléfono</Label>
        <Input
          id="phone"
          placeholder="+54 358 ..."
          className={cn("mt-1", errors.phone && "border-destructive")}
          {...register("phone")}
        />
        <FieldError message={errors.phone?.message} />
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Guardando..." : "Guardar cambios"}
      </Button>
    </form>
  )
}

function PasswordForm() {
  const { mutate: changePassword, isPending } = useChangePassword()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
  })

  const onSubmit = (data: ChangePasswordFormValues) => {
    changePassword(
      { currentPassword: data.currentPassword, newPassword: data.newPassword },
      {
        onSuccess: () => {
          toast.success("Contraseña actualizada")
          reset()
        },
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-4 rounded-xl border border-border bg-card p-5"
    >
      <h2 className="font-heading text-lg font-medium text-foreground">Cambiar contraseña</h2>

      <div>
        <Label htmlFor="currentPassword">Contraseña actual</Label>
        <Input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          className={cn("mt-1", errors.currentPassword && "border-destructive")}
          {...register("currentPassword")}
        />
        <FieldError message={errors.currentPassword?.message} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="newPassword">Nueva contraseña</Label>
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            className={cn("mt-1", errors.newPassword && "border-destructive")}
            {...register("newPassword")}
          />
          <FieldError message={errors.newPassword?.message} />
        </div>
        <div>
          <Label htmlFor="confirmPassword">Confirmar</Label>
          <Input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            className={cn("mt-1", errors.confirmPassword && "border-destructive")}
            {...register("confirmPassword")}
          />
          <FieldError message={errors.confirmPassword?.message} />
        </div>
      </div>

      <Button type="submit" size="sm" variant="outline" disabled={isPending}>
        {isPending ? "Actualizando..." : "Actualizar contraseña"}
      </Button>
    </form>
  )
}

export function ProfileView() {
  const { data: user, isPending } = useMe()

  if (isPending || !user) {
    return (
      <div className="flex items-center justify-center py-32">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 font-heading text-3xl font-semibold text-foreground">Mi perfil</h1>
      <div className="space-y-6">
        <ProfileForm user={user} />
        <PasswordForm />
      </div>
    </div>
  )
}
