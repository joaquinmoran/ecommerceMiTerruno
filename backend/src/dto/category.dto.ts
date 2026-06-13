import { z } from 'zod';

// DTO para crear una categoría. El slug se genera automáticamente a partir del nombre.
export const CreateCategoryDto = z.object({
  name: z.string().min(1).max(100).trim(),
  description: z.string().max(500).trim().optional(),
  parentId: z.string().uuid().optional().nullable(), // UUID de la categoría padre (para subcategorías)
});

// DTO para actualización parcial de una categoría
export const UpdateCategoryDto = CreateCategoryDto.partial();

export type CreateCategoryDto = z.infer<typeof CreateCategoryDto>;
export type UpdateCategoryDto = z.infer<typeof UpdateCategoryDto>;
