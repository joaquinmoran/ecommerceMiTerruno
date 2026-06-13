export type UserRole = "admin" | "customer"

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  phone: string | null
  role: UserRole
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface UpdateMeInput {
  firstName?: string
  lastName?: string
  phone?: string | null
}

export interface ChangePasswordInput {
  currentPassword: string
  newPassword: string
}

export interface AdminUpdateUserInput {
  firstName?: string
  lastName?: string
  phone?: string | null
  role?: UserRole
  isActive?: boolean
}
