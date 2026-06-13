import { z } from 'zod';

/**
 * DTO para iniciar el pago de un pedido.
 * cardToken es un token opaco generado por el SDK del gateway del lado del cliente
 * (ej: Stripe.js), de modo que los datos de la tarjeta nunca pasan por nuestro servidor.
 */
export const CreatePaymentDto = z.object({
  orderId: z.string().uuid(),
  method: z.enum(['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'cash']),
  cardToken: z.string().optional(), // Token de tarjeta provisto por el SDK del gateway (ej: Stripe)
});

export type CreatePaymentDto = z.infer<typeof CreatePaymentDto>;
