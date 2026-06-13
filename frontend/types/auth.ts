import type { User } from "./user"

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  user: User
  tokens: AuthTokens
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  password: string
  phone?: string
}

export interface JwtPayload {
  sub: string
  email: string
  role: "admin" | "customer"
  exp: number
  iat: number
}
