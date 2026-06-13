/**
 * Representa la reseña de un usuario sobre un producto.
 * Un usuario solo puede dejar una reseña por producto (restricción UNIQUE en BD).
 * isVerifiedPurchase se marca automáticamente si el usuario tiene un pedido
 * entregado o enviado que incluye ese producto.
 */
export interface Review {
  id: string;
  userId: string;
  productId: string;
  rating: number;           // Calificación del 1 al 5
  comment: string | null;   // Opinión escrita (opcional)
  isVerifiedPurchase: boolean; // true si el usuario efectivamente compró el producto
  createdAt: Date;
  updatedAt: Date;
}

// Reseña con datos del autor incluidos, usada al listar las reseñas de un producto
export interface ReviewWithUser extends Review {
  userFirstName: string;
  userLastName: string;
}
