import { CartRepository } from '../repositories/cart.repository';
import { ProductRepository } from '../repositories/product.repository';
import { CartWithItems } from '../models/cart.model';
import { AddCartItemDto, UpdateCartItemDto } from '../dto/cart.dto';
import { NotFoundError, BadRequestError } from '../utils/errors';

/**
 * Servicio del carrito de compras.
 * El carrito es 1:1 con el usuario y se crea automáticamente la primera vez.
 * El uso de upsert en el repositorio hace que agregar un producto ya existente
 * simplemente reemplace la cantidad, en lugar de duplicar el ítem.
 */
export class CartService {
  constructor(
    private cartRepo = new CartRepository(),
    private productRepo = new ProductRepository()
  ) {}

  /**
   * Obtiene el carrito del usuario con todos sus ítems y totales.
   * Si el usuario no tiene carrito, lo crea vacío en este momento.
   */
  async getCart(userId: string): Promise<CartWithItems> {
    await this.cartRepo.findOrCreateByUserId(userId);
    const cart = await this.cartRepo.findWithItemsByUserId(userId);
    return cart!;
  }

  /**
   * Agrega un producto al carrito o reemplaza su cantidad si ya existe.
   * Antes de agregar valida que el producto esté activo y tenga stock suficiente.
   * No reserva el stock en este punto; la reserva ocurre al confirmar el pedido.
   */
  async addItem(userId: string, dto: AddCartItemDto): Promise<CartWithItems> {
    const product = await this.productRepo.findById(dto.productId);
    if (!product) throw new NotFoundError('Product');
    if (!product.isActive) throw new BadRequestError('Product is not available');
    if (product.stock < dto.quantity) {
      throw new BadRequestError(`Only ${product.stock} unit(s) available in stock`);
    }

    const cart = await this.cartRepo.findOrCreateByUserId(userId);
    await this.cartRepo.upsertItem(cart.id, dto.productId, dto.quantity);
    return (await this.cartRepo.findWithItemsByUserId(userId))!;
  }

  /**
   * Actualiza la cantidad de un ítem existente en el carrito.
   * Verifica que el ítem exista y que el stock sea suficiente para la nueva cantidad.
   */
  async updateItem(userId: string, productId: string, dto: UpdateCartItemDto): Promise<CartWithItems> {
    const cart = await this.cartRepo.findOrCreateByUserId(userId);
    const item = await this.cartRepo.findItem(cart.id, productId);
    if (!item) throw new NotFoundError('Cart item');

    const product = await this.productRepo.findById(productId);
    if (!product) throw new NotFoundError('Product');
    if (product.stock < dto.quantity) {
      throw new BadRequestError(`Only ${product.stock} unit(s) available in stock`);
    }

    await this.cartRepo.upsertItem(cart.id, productId, dto.quantity);
    return (await this.cartRepo.findWithItemsByUserId(userId))!;
  }

  // Elimina un producto del carrito y devuelve el carrito actualizado
  async removeItem(userId: string, productId: string): Promise<CartWithItems> {
    const cart = await this.cartRepo.findOrCreateByUserId(userId);
    await this.cartRepo.removeItem(cart.id, productId);
    return (await this.cartRepo.findWithItemsByUserId(userId))!;
  }

  // Elimina todos los ítems del carrito (se llama automáticamente al crear un pedido)
  async clearCart(userId: string): Promise<void> {
    const cart = await this.cartRepo.findOrCreateByUserId(userId);
    await this.cartRepo.clearCart(cart.id);
  }
}
