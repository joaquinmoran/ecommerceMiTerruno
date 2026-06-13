import { z } from "zod"

export const discountSchema = z
  .object({
    code: z
      .string()
      .min(3, "Mínimo 3 caracteres")
      .max(50, "Máximo 50 caracteres")
      .transform((v) => v.toUpperCase()),
    description: z.string().max(255).optional(),
    type: z.enum(["percentage", "fixed"]),
    value: z.coerce.number().positive("Debe ser mayor a 0"),
    minOrderAmount: z
      .union([z.literal(""), z.coerce.number().min(0)])
      .optional()
      .transform((v) => (v === "" || v === undefined ? undefined : v)),
    maxUses: z
      .union([z.literal(""), z.coerce.number().int().positive()])
      .optional()
      .transform((v) => (v === "" || v === undefined ? undefined : v)),
    validFrom: z.string().min(1, "Fecha de inicio requerida"),
    validUntil: z.string().min(1, "Fecha de fin requerida"),
    isActive: z.boolean().default(true),
  })
  .refine((data) => new Date(data.validUntil) > new Date(data.validFrom), {
    message: "Debe ser posterior a la fecha de inicio",
    path: ["validUntil"],
  })

export type DiscountFormValues = z.infer<typeof discountSchema>
