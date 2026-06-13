export interface Category {
  id: string
  name: string
  description: string | null
  slug: string
  parentId: string | null
  createdAt: string
  updatedAt: string
  children?: Category[]
}

export interface CreateCategoryInput {
  name: string
  description?: string
  parentId?: string | null
}

export type UpdateCategoryInput = Partial<CreateCategoryInput>
