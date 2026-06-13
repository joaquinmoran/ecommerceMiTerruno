import { Request, Response, NextFunction } from 'express';
import { PaymentService } from '../services/payment.service';
import { CreatePaymentDto } from '../dto/payment.dto';
import { sendSuccess, sendCreated } from '../utils/api-response';

const paymentService = new PaymentService();

// Procesa el pago de un pedido. Verifica que el pedido pertenezca al usuario y esté en estado
// pendiente, luego delega al gateway de pago (mock). En transacción: crea el registro de pago
// y actualiza el estado del pedido a 'confirmed' o 'failed' según la respuesta del gateway.
export async function createPayment(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreatePaymentDto.parse(req.body);
    const payment = await paymentService.createPayment(req.user!.sub, dto);
    sendCreated(res, payment);
  } catch (err) {
    next(err);
  }
}

// Devuelve el detalle de un pago por su ID.
// Los clientes solo pueden ver sus propios pagos; los admins pueden ver cualquiera.
export async function getPaymentById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isAdmin = req.user!.role === 'admin';
    const payment = await paymentService.getPaymentById(req.params.id, req.user!.sub, isAdmin);
    sendSuccess(res, payment);
  } catch (err) {
    next(err);
  }
}

// Recibe notificaciones asíncronas del gateway de pago (webhook).
// Actualiza el estado del pago y del pedido según el evento recibido.
// Este endpoint no requiere autenticación JWT; la seguridad se delega al gateway (firma HMAC, etc.).
export async function handleWebhook(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await paymentService.handleWebhook(req.body);
    sendSuccess(res, { received: true });
  } catch (err) {
    next(err);
  }
}
