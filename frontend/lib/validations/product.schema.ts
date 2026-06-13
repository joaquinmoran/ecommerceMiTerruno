import { z } from "zod"

const currentYear = new Date().getFullYear()

// HTML number inputs return "" when empty — treat that as undefined
const optionalInt = (min: number, max: number, minMsg: string, maxMsg: string) =>
  z
    .union([z.literal(""), z.coerce.number().int().min(min, minMsg).max(max, maxMsg)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : v))

const optionalFloat = (min: number, max: number) =>
  z
    .union([z.literal(""), z.coerce.number().min(min).max(max)])
    .optional()
    .transform((v) => (v === "" || v === undefined ? undefined : v))

export const productSchema = z.object({
  name: z.string().min(1, "El nombre es obligatorio").max(255, "Máximo 255 caracteres"),
  price: z.coerce.number("El precio es obligatorio").positive("Debe ser mayor a 0"),
  stock: z.coerce.number().int().nonnegative("No puede ser negativo").default(0),
  description: z.string().max(2000, "Máximo 2000 caracteres").optional(),
  categoryId: z.string().optional(),
  sku: z.string().max(100, "Máximo 100 caracteres").optional(),
  winery: z.string().max(255).optional(),
  grapeVariety: z.string().max(255).optional(),
  region: z.string().max(255).optional(),
  country: z.string().max(100).optional(),
  vintageYear: optionalInt(1800, currentYear, "Mínimo 1800", `Máximo ${currentYear}`),
  alcoholContent: optionalFloat(0, 100),
  volumeMl: z.coerce.number().int().positive("Debe ser positivo").default(750),
  isActive: z.boolean().default(true),
})

export const imageSchema = z.object({
  url: z.string().url("URL inválida").min(1, "La URL es obligatoria"),
  altText: z.string().max(255).optional(),
  isPrimary: z.boolean().default(false),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
})

export const productWithImagesSchema = productSchema.extend({
  images: z.array(imageSchema).default([]),
})

export type ProductFormValues = z.infer<typeof productSchema>
export type ImageFormValues = z.infer<typeof imageSchema>
export type ProductWithImagesFormValues = z.infer<typeof productWithImagesSchema>
