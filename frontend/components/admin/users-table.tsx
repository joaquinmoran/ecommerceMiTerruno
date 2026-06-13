"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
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
import { useUsers, useUpdateUser, useDeleteUser } from "@/lib/hooks/use-users"
import { useAuth } from "@/lib/hooks/use-auth"
import { formatShortDate } from "@/lib/utils/format"
import { handleApiError } from "@/lib/utils/errors"
import type { User, UserRole } from "@/types/user"

function RoleSelect({ user, disabled }: { user: User; disabled: boolean }) {
  const { mutate: updateUser, isPending } = useUpdateUser()

  return (
    <Select
      value={user.role}
      onValueChange={(value) => {
        if (!value || value === user.role) return
        updateUser(
          { id: user.id, role: value as UserRole },
          {
            onSuccess: () => toast.success(`Rol de ${user.firstName} actualizado`),
            onError: (err) => toast.error(handleApiError(err)),
          }
        )
      }}
      disabled={disabled || isPending}
    >
      <SelectTrigger className="h-8 w-32 text-xs">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="customer">Cliente</SelectItem>
        <SelectItem value="admin">Admin</SelectItem>
      </SelectContent>
    </Select>
  )
}

export function UsersTable() {
  const [page, setPage] = useState(1)
  const { user: currentUser } = useAuth()
  const { data, isPending } = useUsers({ page, limit: 20 })
  const { mutate: updateUser } = useUpdateUser()
  const { mutate: deleteUser } = useDeleteUser()

  const users = data?.data ?? []
  const meta = data?.meta

  const handleToggleActive = (user: User) => {
    updateUser(
      { id: user.id, isActive: !user.isActive },
      {
        onSuccess: () =>
          toast.success(`Usuario ${user.isActive ? "desactivado" : "activado"}`),
        onError: (err) => toast.error(handleApiError(err)),
      }
    )
  }

  const handleDelete = (user: User) => {
    if (!window.confirm(`¿Eliminar al usuario ${user.email}? Esta acción no se puede deshacer.`))
      return
    deleteUser(user.id, {
      onSuccess: () => toast.success("Usuario eliminado"),
      onError: (err) => toast.error(handleApiError(err)),
    })
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold text-foreground">Usuarios</h1>

      {isPending ? (
        <div className="flex justify-center py-20">
          <LoadingSpinner size="lg" />
        </div>
      ) : users.length === 0 ? (
        <EmptyState message="No hay usuarios registrados" />
      ) : (
        <>
          <div className="rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Registro</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="w-20 text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isSelf = user.id === currentUser?.id
                  return (
                    <TableRow key={user.id}>
                      <TableCell>
                        <p className="font-medium text-foreground">
                          {user.firstName} {user.lastName}
                          {isSelf && (
                            <span className="ml-2 text-xs text-muted-foreground">(vos)</span>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">{user.email}</p>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {formatShortDate(user.createdAt)}
                      </TableCell>
                      <TableCell>
                        <RoleSelect user={user} disabled={isSelf} />
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => !isSelf && handleToggleActive(user)}
                          disabled={isSelf}
                          className="disabled:cursor-not-allowed"
                          title={isSelf ? "No podés desactivarte a vos mismo" : "Cambiar estado"}
                        >
                          <Badge
                            variant="outline"
                            className={
                              user.isActive
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-500"
                                : "border-border bg-muted text-muted-foreground"
                            }
                          >
                            {user.isActive ? "Activo" : "Inactivo"}
                          </Badge>
                        </button>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <button
                            onClick={() => handleDelete(user)}
                            disabled={isSelf}
                            className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label="Eliminar usuario"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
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
