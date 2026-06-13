export interface Address {
  id: string
  userId: string
  label: string | null
  street: string
  city: string
  state: string | null
  country: string
  zipCode: string | null
  isDefault: boolean
  createdAt: string
}

export interface CreateAddressInput {
  label?: string
  street: string
  city: string
  state?: string
  country: string
  zipCode?: string
  isDefault?: boolean
}

export type UpdateAddressInput = Partial<CreateAddressInput>
