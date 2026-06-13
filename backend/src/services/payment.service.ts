import { PaymentRepository } from '../repositories/payment.repository';
import { OrderRepository } from '../repositories/order.repository';
import { CreatePaymentDto } from '../dto/payment.dto';
import { Payment } from '../models/payment.model';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { withTransaction } from '../config/database';
import { v4 as uuidv4 } from 'uuid';

/**
 * Servicio de pagos.
 * Actualmente usa una implementación mock del gateway. Para integrar un gateway real
 * (Stripe, MercadoPago, Payoneer, etc.) solo hay que reemplazar processPaymentGateway().
 * El flujo y la lógica de negocio no cambian.
 */
export class PaymentService {
  constructor(
    private paymentRepo = new PaymentRepository(),
    private orderRepo = new OrderRepository()
  ) {}

  /**
   * Inicia y procesa el pago de un pedido dentro de una transacción.
   *
   * Flujo:
   * 1. Verifica que el pedido exista y pertenezca al usuario
   * 2. Verifica que el pedido esté en un estado pagable ('pending' o 'confirmed')
   * 3. Verifica que no haya un pago completado previo
   * 4. Crea el registro de pago con estado 'pending'
   * 5. Llama al gateway externo
   * 6. Actualiza el estado del pago según la respuesta del gateway
   * 7. Si el pago fue exitoso, cambia el pedido a 'confirmed'
   */
  async createPayment(userId: string, dto: CreatePaymentDto): Promise<Payment> {
    const order = await this.orderRepo.findById(dto.orderId);
    if (!order) throw new NotFoundError('Order');
    if (order.userId !== userId) throw new ForbiddenError('Access denied');

    const allowed = ['pending', 'confirmed'];
    if (!allowed.includes(order.status)) {
      throw new BadRequestError(`Cannot process payment for order with status "${order.status}"`);
    }

    // Evita doble pago si el cliente envía la solicitud más de una vez
    const existingPayment = await this.paymentRepo.findByOrderId(dto.orderId);
    if (existingPayment?.status === 'completed') {
      throw new BadRequestError('Order already paid');
    }

    return withTransaction(async (client) => {
      const payment = await this.paymentRepo.create(
        { orderId: dto.orderId, method: dto.method, amount: order.total },
        client
      );

      const gatewayResult = await this.processPaymentGateway(dto);

      const updatedPayment = await this.paymentRepo.updateStatus(
        payment.id,
        gatewayResult.success ? 'completed' : 'failed',
        gatewayResult.transactionId,
        gatewayResult.response,
        client
      );

      // Solo confirma el pedido si el pago fue aprobado por el gateway
      if (gatewayResult.success) {
        await this.orderRepo.updateStatus(dto.orderId, 'confirmed', client);
      }

      return updatedPayment!;
    });
  }

  // Devuelve el pago por ID. Los clientes solo pueden ver pagos de sus propios pedidos.
  async getPaymentById(id: string, userId: string, isAdmin: boolean): Promise<Payment> {
    const payment = await this.paymentRepo.findById(id);
    if (!payment) throw new NotFoundError('Payment');

    if (!isAdmin) {
      const order = await this.orderRepo.findById(payment.orderId);
      if (order?.userId !== userId) throw new ForbiddenError('Access denied');
    }

    return payment;
  }

  // Punto de entrada para notificaciones asincrónicas del gateway (webhooks)
  async handleWebhook(body: unknown): Promise<void> {
    // TODO: implementar validación de firma y actualización de estado según el gateway real
    console.log('Webhook received:', body);
  }

  /**
   * Simulación del procesador de pagos externo.
   * En producción, reemplazar esta función con el SDK del gateway elegido:
   *   - Stripe: stripe.paymentIntents.create(...)
   *   - MercadoPago: mercadopago.payment.create(...)
   * La función debe devolver { success, transactionId, response }.
   */
  private async processPaymentGateway(dto: CreatePaymentDto): Promise<{
    success: boolean;
    transactionId?: string;
    response: Record<string, unknown>;
  }> {
    await new Promise((r) => setTimeout(r, 100)); // Simula latencia de red

    return {
      success: true,
      transactionId: `TXN-${uuidv4()}`,
      response: {
        gateway: 'mock',
        method: dto.method,
        processedAt: new Date().toISOString(),
      },
    };
  }
}
