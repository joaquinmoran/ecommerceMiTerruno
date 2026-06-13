import { z } from "zod"

export const createOrderSchema = z.object({
  shippingAddressId: z.string().min(1, "Seleccioná una dirección de envío"),
  billingAddressId: z.string().min(1, "Seleccioná una dirección de facturación"),
  discountCode: z.string().optional(),
  notes: z.string().max(500, "Máximo 500 caracteres").optional(),
})

export type CreateOrderFormValues = z.infer<typeof createOrderSchema>
