import type { Money } from "./api"

export interface Product {
  id: string
  name: string
  description: string | null
  price: Money
  stock: number
  // El listado trae primaryImageUrl (subselect SQL); el detalle trae images[] en su lugar
  primaryImageUrl?: string | null
  images?: ProductImage[]
  sku: string | null
  winery: string | null
  grapeVariety: string | null
  region: string | null
  country: string | null
  vintageYear: number | null
  alcoholContent: string | null
  volumeMl: number | null
  isActive: boolean
  categoryId: string | null
  categoryName: string | null
  averageRating: number | null
  reviewCount: number
  createdAt: string
  updatedAt: string
}

export interface CreateProductInput {
  name: string
  description?: string
  price: number
  stock: number
  primaryImageUrl?: string
  categoryId?: string
  sku?: string
  winery?: string
  grapeVariety?: string
  region?: string
  country?: string
  vintageYear?: number
  alcoholContent?: number
  volumeMl?: number
  isActive?: boolean
}

export type UpdateProductInput = Partial<CreateProductInput>

export interface ProductsParams {
  page?: number
  limit?: number
  categoryId?: string
  search?: string
  minPrice?: number
  maxPrice?: number
  country?: string
  region?: string
  winery?: string
  vintageYear?: number
  isActive?: boolean
  sortBy?: "price" | "name" | "createdAt" | "vintageYear"
  sortOrder?: "asc" | "desc"
}

export interface ProductImage {
  id: string
  productId: string
  url: string
  altText: string | null
  isPrimary: boolean
  sortOrder: number
  createdAt: string
}

export interface AddImageInput {
  url: string
  altText?: string
  isPrimary?: boolean
  sortOrder?: number
}
