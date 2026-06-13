import type { Money } from "./api"

export type DiscountType = "percentage" | "fixed"

export interface Discount {
  id: string
  code: string
  description: string | null
  type: DiscountType
  value: Money
  minOrderAmount: Money
  maxDiscountAmount: Money | null
  maxUses: number | null
  usesCount: number
  validFrom: string
  validUntil: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ValidateDiscountResponse {
  discount: Discount
  discountAmount: number
}

export interface CreateDiscountInput {
  code: string
  description?: string
  type: DiscountType
  value: number
  minOrderAmount?: number
  maxDiscountAmount?: number | null
  maxUses?: number | null
  validFrom: string
  validUntil: string
  isActive?: boolean
}

export type UpdateDiscountInput = Partial<CreateDiscountInput>
