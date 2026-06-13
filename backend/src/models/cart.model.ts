/**
 * Representa el carrito de compras de un usuario.
 * Existe una relación 1:1 entre usuario y carrito: se crea automáticamente
 * la primera vez que el usuario interactúa con él y persiste hasta que
 * se convierte en un pedido.
 */
export interface Cart {
  id: string;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
}

// Representa un ítem dentro del carrito (producto + cantidad deseada)
export interface CartItem {
  id: string;
  cartId: string;
  productId: string;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

// Ítem del carrito enriquecido con los datos del producto asociado.
// Incluye subtotal ya calculado (quantity × productPrice).
export interface CartItemWithProduct extends CartItem {
  productName: string;
  productPrice: number;
  productStock: number;     // Stock disponible al momento de la consulta
  productImageUrl: string | null;
  subtotal: number;         // quantity × productPrice
}

// Carrito completo con todos sus ítems y los totales calculados
export interface CartWithItems extends Cart {
  items: CartItemWithProduct[];
  total: number;      // Suma de todos los subtotales
  itemCount: number;  // Cantidad total de unidades (no de líneas distintas)
}
