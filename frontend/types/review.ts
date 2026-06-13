export interface Review {
  id: string
  userId: string
  productId: string
  rating: number
  comment: string | null
  isVerifiedPurchase: boolean
  createdAt: string
  updatedAt: string
}

export interface ReviewWithUser extends Review {
  userFirstName: string
  userLastName: string
}

export interface CreateReviewInput {
  rating: number
  comment?: string
}

export type UpdateReviewInput = Partial<CreateReviewInput>
