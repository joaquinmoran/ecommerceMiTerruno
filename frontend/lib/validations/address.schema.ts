import { z } from "zod"

export const addressSchema = z.object({
  label: z.string().max(50, "Máximo 50 caracteres").optional(),
  street: z.string().min(3, "Dirección requerida").max(255),
  city: z.string().min(2, "Ciudad requerida").max(100),
  state: z.string().max(100).optional(),
  country: z.string().min(2, "País requerido").max(100),
  zipCode: z.string().max(20).optional(),
  isDefault: z.boolean().optional(),
})

export type AddressFormValues = z.infer<typeof addressSchema>
