import { apiGet, apiGetPaginated, apiPut, apiPatch, apiDelete } from "./client"
import type { User, UpdateMeInput, ChangePasswordInput, AdminUpdateUserInput } from "@/types/user"
import type { PaginatedResponse, PaginationParams } from "@/types/api"

export const usersApi = {
  me: (): Promise<User> => apiGet<User>("/users/me"),

  updateMe: (body: UpdateMeInput): Promise<User> => apiPut<User>("/users/me", body),

  changePassword: (body: ChangePasswordInput): Promise<{ message: string }> =>
    apiPatch<{ message: string }>("/users/me/password", body),

  list: (params?: PaginationParams): Promise<PaginatedResponse<User>> =>
    apiGetPaginated<User>("/users", params as Record<string, unknown>),

  get: (id: string): Promise<User> => apiGet<User>(`/users/${id}`),

  update: (id: string, body: AdminUpdateUserInput): Promise<User> =>
    apiPut<User>(`/users/${id}`, body),

  remove: (id: string): Promise<void> => apiDelete(`/users/${id}`),
}
