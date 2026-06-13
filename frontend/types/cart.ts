import type { Money } from "./api"

export interface CartItem {
  id: string
  cartId: string
  productId: string
  quantity: number
  productName: string
  productPrice: Money
  productStock: number
  productImageUrl: string | null
  subtotal: Money
  createdAt: string
  updatedAt: string
}

export interface Cart {
  id: string
  userId: string
  items: CartItem[]
  // El backend calcula `total` concatenando strings de pg — NO usarlo.
  // Calcular siempre client-side: sum(Number(productPrice) * quantity).
  total: Money
  itemCount: number
  createdAt: string
  updatedAt: string
}

export interface AddToCartInput {
  productId: string
  quantity: number
}

export interface UpdateCartItemInput {
  quantity: number
}

export function cartItemSubtotal(item: CartItem): number {
  return Number(item.productPrice) * item.quantity
}

export function cartTotal(cart: Pick<Cart, "items">): number {
  return cart.items.reduce((sum, item) => sum + cartItemSubtotal(item), 0)
}
