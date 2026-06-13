import { z } from 'zod';

// DTO para agregar un producto al carrito. Si el producto ya existe, se reemplaza la cantidad.
export const AddCartItemDto = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive('Quantity must be at least 1'),
});

// DTO para actualizar la cantidad de un ítem ya existente en el carrito
export const UpdateCartItemDto = z.object({
  quantity: z.number().int().positive('Quantity must be at least 1'),
});

export type AddCartItemDto = z.infer<typeof AddCartItemDto>;
export type UpdateCartItemDto = z.infer<typeof UpdateCartItemDto>;
