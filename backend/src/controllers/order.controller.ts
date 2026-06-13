import { Request, Response, NextFunction } from 'express';
import { OrderService } from '../services/order.service';
import { CreateOrderDto, UpdateOrderStatusDto, OrderFiltersDto } from '../dto/order.dto';
import { sendSuccess, sendCreated } from '../utils/api-response';

const orderService = new OrderService();

// Devuelve pedidos paginados con filtros opcionales.
// Los administradores ven todos los pedidos; los clientes solo ven los propios.
export async function getOrders(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = OrderFiltersDto.parse(req.query);
    const isAdmin = req.user!.role === 'admin';
    const result = isAdmin
      ? await orderService.getAllOrders(filters)
      : await orderService.getMyOrders(req.user!.sub, filters);
    sendSuccess(res, result.orders, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

// Devuelve el detalle completo de un pedido (ítems + dirección de envío).
// Los clientes solo pueden ver sus propios pedidos; los admins pueden ver cualquiera.
export async function getOrderById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isAdmin = req.user!.role === 'admin';
    const order = await orderService.getOrderById(req.params.id, req.user!.sub, isAdmin);
    sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}

// Crea un nuevo pedido a partir del carrito del usuario. Ejecuta en transacción:
// crea el pedido, sus ítems, decrementa el stock, incrementa el contador del descuento
// y vacía el carrito. Lanza error si algún producto no tiene stock suficiente.
export async function createOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateOrderDto.parse(req.body);
    const order = await orderService.createOrder(req.user!.sub, dto);
    sendCreated(res, order);
  } catch (err) {
    next(err);
  }
}

// Actualiza el estado de un pedido siguiendo las transiciones válidas del flujo de entrega.
// Solo para administradores (el cliente usa cancelOrder para cancelar).
export async function updateOrderStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateOrderStatusDto.parse(req.body);
    const order = await orderService.updateOrderStatus(req.params.id, dto);
    sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}

// Cancela un pedido y revierte el stock de todos sus ítems.
// Los clientes solo pueden cancelar sus propios pedidos; los admins pueden cancelar cualquiera.
export async function cancelOrder(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isAdmin = req.user!.role === 'admin';
    const order = await orderService.cancelOrder(req.params.id, req.user!.sub, isAdmin);
    sendSuccess(res, order);
  } catch (err) {
    next(err);
  }
}
