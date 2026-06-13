import { z } from 'zod';

/**
 * DTO para crear un pedido a partir del carrito activo del usuario.
 * El sistema toma los ítems del carrito automáticamente; el cliente solo indica
 * las direcciones, el costo de envío y el cupón de descuento (opcional).
 */
export const CreateOrderDto = z.object({
  shippingAddressId: z.string().uuid(), // Debe pertenecer al usuario autenticado
  billingAddressId: z.string().uuid(),  // Puede ser la misma que la de envío
  discountCode: z.string().trim().optional(), // Código de cupón; se valida en el servicio
  shippingCost: z.number().min(0).default(0),
  notes: z.string().max(500).trim().optional(),
});

/**
 * DTO para que el administrador cambie el estado de un pedido.
 * Las transiciones válidas son validadas por el servicio; no todos los estados son alcanzables
 * desde cualquier estado actual (ej: no se puede pasar de 'delivered' a 'pending').
 */
export const UpdateOrderStatusDto = z.object({
  status: z.enum([
    'pending',
    'confirmed',
    'processing',
    'shipped',
    'delivered',
    'cancelled',
    'refunded',
  ]),
});

// DTO para filtrar el listado de pedidos. Los admins pueden filtrar por userId y status.
export const OrderFiltersDto = z.object({
  status: z
    .enum(['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'])
    .optional(),
  userId: z.string().uuid().optional(), // Solo usado por admins para ver pedidos de otros usuarios
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type CreateOrderDto = z.infer<typeof CreateOrderDto>;
export type UpdateOrderStatusDto = z.infer<typeof UpdateOrderStatusDto>;
export type OrderFiltersDto = z.infer<typeof OrderFiltersDto>;
