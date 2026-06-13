export const QK = {
  products: {
    all:    () => ["products"] as const,
    list:   (params?: object) => ["products", "list", params] as const,
    detail: (id: string) => ["products", id] as const,
  },
  categories: {
    all:    () => ["categories"] as const,
    detail: (id: string) => ["categories", id] as const,
  },
  cart: () => ["cart"] as const,
  orders: {
    all:    () => ["orders"] as const,
    list:   (params?: object) => ["orders", "list", params] as const,
    detail: (id: string) => ["orders", id] as const,
  },
  addresses: () => ["addresses"] as const,
  reviews: {
    byProduct: (productId: string, params?: object) => ["reviews", { productId }, params] as const,
  },
  discounts: () => ["discounts"] as const,
  users: {
    all:    () => ["users"] as const,
    list:   (params?: object) => ["users", "list", params] as const,
    me:     () => ["users", "me"] as const,
  },
}
