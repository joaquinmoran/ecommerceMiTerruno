import { Request, Response, NextFunction } from 'express';
import { CartService } from '../services/cart.service';
import { AddCartItemDto, UpdateCartItemDto } from '../dto/cart.dto';
import { sendSuccess, sendNoContent } from '../utils/api-response';

const cartService = new CartService();

// Devuelve el carrito del usuario autenticado con sus ítems, total y cantidad de productos.
// Si el carrito no existe, se crea automáticamente.
export async function getCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cart = await cartService.getCart(req.user!.sub);
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
}

// Agrega un producto al carrito. Si ya existe, suma la cantidad al valor actual.
// Verifica que el producto exista y que haya stock suficiente.
export async function addItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = AddCartItemDto.parse(req.body);
    const cart = await cartService.addItem(req.user!.sub, dto);
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
}

// Actualiza la cantidad de un producto en el carrito. Si quantity es 0, elimina el ítem.
// Verifica stock disponible antes de actualizar.
export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateCartItemDto.parse(req.body);
    const cart = await cartService.updateItem(req.user!.sub, req.params.productId, dto);
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
}

// Elimina un producto específico del carrito del usuario autenticado.
export async function removeItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cart = await cartService.removeItem(req.user!.sub, req.params.productId);
    sendSuccess(res, cart);
  } catch (err) {
    next(err);
  }
}

// Elimina todos los ítems del carrito. Se llama automáticamente al completar un pedido.
export async function clearCart(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await cartService.clearCart(req.user!.sub);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
