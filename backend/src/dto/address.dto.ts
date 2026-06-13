import { z } from 'zod';

// DTO para crear una nueva dirección postal asociada al usuario autenticado
export const CreateAddressDto = z.object({
  label: z.string().max(50).trim().optional(),        // Etiqueta libre, ej: 'Casa', 'Oficina'
  street: z.string().min(1).max(255).trim(),
  city: z.string().min(1).max(100).trim(),
  state: z.string().max(100).trim().optional(),
  country: z.string().min(1).max(100).trim(),
  zipCode: z.string().max(20).trim().optional(),
  isDefault: z.boolean().optional().default(false),  // Si es true, se desmarcan las demás como default
});

// DTO para actualizar parcialmente una dirección; todos los campos son opcionales
export const UpdateAddressDto = CreateAddressDto.partial();

export type CreateAddressDto = z.infer<typeof CreateAddressDto>;
export type UpdateAddressDto = z.infer<typeof UpdateAddressDto>;
