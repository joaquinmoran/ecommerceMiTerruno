import { z } from 'zod';

/**
 * DTO para crear un cupón de descuento.
 * El código se convierte automáticamente a mayúsculas.
 * Se valida que validUntil sea posterior a validFrom para evitar cupones inválidos desde el inicio.
 */
const CreateDiscountBase = z.object({
  code: z.string().min(3).max(50).trim().toUpperCase(),
  description: z.string().max(255).trim().optional(),
  type: z.enum(['percentage', 'fixed']),
  value: z.number().positive(), // Porcentaje (ej: 10 = 10%) o monto fijo (ej: 500)
  minOrderAmount: z.number().min(0).default(0),         // Monto mínimo del pedido para activar el cupón
  maxDiscountAmount: z.number().positive().optional().nullable(), // Tope para descuentos porcentuales
  maxUses: z.number().int().positive().optional().nullable(),     // null = usos ilimitados
  validFrom: z.string().datetime(),   // ISO 8601, ej: "2025-01-01T00:00:00Z"
  validUntil: z.string().datetime(),
  isActive: z.boolean().default(true),
});

export const CreateDiscountDto = CreateDiscountBase.refine(
  (d) => new Date(d.validUntil) > new Date(d.validFrom),
  { message: 'validUntil must be after validFrom', path: ['validUntil'] },
);

// DTO para actualización parcial de un cupón existente
export const UpdateDiscountDto = CreateDiscountBase.partial();

// DTO para que el usuario verifique si un código es válido antes de confirmar el pedido
export const ValidateDiscountDto = z.object({
  code: z.string().min(1).trim().toUpperCase(),
  orderAmount: z.number().positive(), // Monto actual del carrito, necesario para validar el mínimo
});

export type CreateDiscountDto = z.infer<typeof CreateDiscountDto>;
export type UpdateDiscountDto = z.infer<typeof UpdateDiscountDto>;
export type ValidateDiscountDto = z.infer<typeof ValidateDiscountDto>;
