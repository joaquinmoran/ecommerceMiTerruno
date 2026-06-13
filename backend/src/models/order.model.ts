/**
 * Estados posibles de un pedido. El flujo habitual es:
 * pending → confirmed → processing → shipped → delivered
 * Desde pending o confirmed también se puede pasar a cancelled.
 * Un pedido entregado puede pasar a refunded.
 */
export type OrderStatus =
  | 'pending'     // Pedido creado, esperando confirmación/pago
  | 'confirmed'   // Pago recibido, listo para preparar
  | 'processing'  // En preparación / armado del envío
  | 'shipped'     // Despachado al courier
  | 'delivered'   // Recibido por el cliente
  | 'cancelled'   // Cancelado (se revierte el stock)
  | 'refunded';   // Reembolsado

/**
 * Representa un pedido realizado por un usuario.
 * Los montos (subtotal, discountAmount, shippingCost, total) se guardan al momento
 * de la creación para preservar el historial aunque los precios cambien luego.
 */
export interface Order {
  id: string;
  userId: string;
  status: OrderStatus;
  subtotal: number;          // Suma de los ítems sin descuento ni envío
  discountAmount: number;    // Monto descontado por el cupón aplicado
  shippingCost: number;
  total: number;             // subtotal - discountAmount + shippingCost
  discountId: string | null; // Cupón utilizado (puede ser null si no se aplicó ninguno)
  shippingAddressId: string;
  billingAddressId: string;
  notes: string | null;      // Observaciones del cliente
  createdAt: Date;
  updatedAt: Date;
}

// Línea de detalle dentro de un pedido. El unitPrice se congela al momento de la compra.
export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;  // Precio al momento de la compra (no varía si el producto cambia de precio)
  subtotal: number;   // quantity × unitPrice
  createdAt: Date;
}

// Ítem del pedido con el nombre del producto incluido para mostrar en el detalle
export interface OrderItemWithProduct extends OrderItem {
  productName: string;
}

// Pedido completo con sus ítems y la dirección de envío desnormalizada para consultas
export interface OrderWithItems extends Order {
  items: OrderItemWithProduct[];
  shippingAddress?: {
    street: string;
    city: string;
    state: string | null;
    country: string;
    zipCode: string | null;
  };
}
