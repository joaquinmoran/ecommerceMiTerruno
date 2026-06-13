// Métodos de pago aceptados por el sistema
export type PaymentMethod =
  | 'credit_card'
  | 'debit_card'
  | 'paypal'
  | 'bank_transfer'
  | 'cash';

/**
 * Estados del pago durante su ciclo de vida:
 * pending → processing → completed (flujo exitoso)
 *                      → failed    (fallo en el gateway)
 * completed → refunded             (cuando se anula un pago ya acreditado)
 */
export type PaymentStatus =
  | 'pending'    // Pago registrado pero aún no procesado
  | 'processing' // Siendo procesado por el gateway
  | 'completed'  // Acreditado correctamente
  | 'failed'     // Rechazado por el gateway
  | 'refunded';  // Revertido/devuelto al cliente

/**
 * Representa un intento de pago asociado a un pedido.
 * gatewayResponse almacena la respuesta cruda del procesador de pagos (Stripe, MercadoPago, etc.)
 * como JSONB para tener trazabilidad completa sin afectar el modelo.
 */
export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  transactionId: string | null;                    // ID devuelto por el gateway externo
  gatewayResponse: Record<string, unknown> | null; // Respuesta completa del gateway (para auditoría)
  createdAt: Date;
  updatedAt: Date;
}
