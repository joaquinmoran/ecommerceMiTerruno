import { apiGet, apiPost, apiPut, apiDelete } from "./client"
import type { Cart, AddToCartInput, UpdateCartItemInput } from "@/types/cart"

export const cartApi = {
  get: (): Promise<Cart> => apiGet<Cart>("/cart"),

  addItem: (body: AddToCartInput): Promise<Cart> => apiPost<Cart>("/cart/items", body),

  updateItem: (productId: string, body: UpdateCartItemInput): Promise<Cart> =>
    apiPut<Cart>(`/cart/items/${productId}`, body),

  removeItem: (productId: string): Promise<Cart> => apiDelete<Cart>(`/cart/items/${productId}`),

  clear: (): Promise<void> => apiDelete("/cart"),
}
