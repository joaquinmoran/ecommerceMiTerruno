import { z } from 'zod';

// DTO para crear una reseña. Un usuario solo puede dejar una por producto (validado en el servicio).
export const CreateReviewDto = z.object({
  rating: z.number().int().min(1).max(5), // Calificación del 1 (pésimo) al 5 (excelente)
  comment: z.string().max(1000).trim().optional(),
});

// DTO para editar una reseña propia; todos los campos son opcionales
export const UpdateReviewDto = CreateReviewDto.partial();

export type CreateReviewDto = z.infer<typeof CreateReviewDto>;
export type UpdateReviewDto = z.infer<typeof UpdateReviewDto>;
