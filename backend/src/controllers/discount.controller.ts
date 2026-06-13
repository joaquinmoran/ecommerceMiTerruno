import { Request, Response, NextFunction } from 'express';
import { DiscountService } from '../services/discount.service';
import { CreateDiscountDto, UpdateDiscountDto, ValidateDiscountDto } from '../dto/discount.dto';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/api-response';

const discountService = new DiscountService();

// Lista todos los descuentos con paginación. Solo para administradores.
export async function getDiscounts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await discountService.getAll(req.query.page, req.query.limit);
    sendSuccess(res, result.discounts, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

// Devuelve un descuento por su ID. Solo para administradores.
export async function getDiscountById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const discount = await discountService.getById(req.params.id);
    sendSuccess(res, discount);
  } catch (err) {
    next(err);
  }
}

// Crea un nuevo código de descuento (porcentaje o monto fijo). Solo para administradores.
export async function createDiscount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateDiscountDto.parse(req.body);
    const discount = await discountService.create(dto);
    sendCreated(res, discount);
  } catch (err) {
    next(err);
  }
}

// Actualiza los datos de un descuento existente. Solo para administradores.
export async function updateDiscount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateDiscountDto.parse(req.body);
    const discount = await discountService.update(req.params.id, dto);
    sendSuccess(res, discount);
  } catch (err) {
    next(err);
  }
}

// Elimina un descuento permanentemente. Solo para administradores.
export async function deleteDiscount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await discountService.delete(req.params.id);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}

// Valida un código de descuento y calcula el ahorro para un monto de pedido dado.
// Disponible para clientes autenticados al momento de realizar un pedido.
// Verifica que el código esté activo, dentro del período de vigencia, con usos disponibles
// y que el monto supere el mínimo requerido.
export async function validateDiscount(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = ValidateDiscountDto.parse(req.body);
    const result = await discountService.validate(dto);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
}
