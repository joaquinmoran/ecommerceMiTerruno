import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { usersApi } from "@/lib/api/users"
import { QK } from "@/lib/query-keys"
import { useAuthStore } from "@/lib/stores/auth.store"
import type { UpdateMeInput, ChangePasswordInput, AdminUpdateUserInput } from "@/types/user"
import type { PaginationParams } from "@/types/api"

export function useMe() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  return useQuery({
    queryKey: QK.users.me(),
    queryFn: usersApi.me,
    enabled: isAuthenticated,
  })
}

export function useUpdateMe() {
  const qc = useQueryClient()
  const setUser = useAuthStore((s) => s.setUser)
  return useMutation({
    mutationFn: (body: UpdateMeInput) => usersApi.updateMe(body),
    onSuccess: (user) => {
      setUser(user)
      qc.invalidateQueries({ queryKey: QK.users.me() })
    },
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (body: ChangePasswordInput) => usersApi.changePassword(body),
  })
}

export function useUsers(params?: PaginationParams) {
  return useQuery({
    queryKey: QK.users.list(params),
    queryFn: () => usersApi.list(params),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & AdminUpdateUserInput) =>
      usersApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.users.all() }),
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => usersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: QK.users.all() }),
  })
}
