import { DiscountRepository } from '../repositories/discount.repository';
import { CreateDiscountDto, UpdateDiscountDto, ValidateDiscountDto } from '../dto/discount.dto';
import { Discount } from '../models/discount.model';
import { NotFoundError, ConflictError, BadRequestError } from '../utils/errors';
import { buildMeta, parsePagination } from '../utils/pagination';

// Resultado de la validación de un cupón: devuelve el descuento y el monto calculado
export interface DiscountValidationResult {
  discount: Discount;
  discountAmount: number; // Monto a descontar del pedido (ya calculado y redondeado a 2 decimales)
}

/**
 * Servicio de descuentos/cupones.
 * La lógica de cálculo del descuento aplica las reglas de negocio:
 * - Para tipo 'percentage': aplica el porcentaje y respeta el tope (maxDiscountAmount) si existe.
 * - Para tipo 'fixed': descuenta el monto fijo pero nunca más que el total del pedido.
 */
export class DiscountService {
  constructor(private discountRepo = new DiscountRepository()) {}

  async getAll(page: unknown, limit: unknown) {
    const pagination = parsePagination(page, limit);
    const { discounts, total } = await this.discountRepo.findAll(pagination.limit, pagination.offset);
    return { discounts, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  async getById(id: string): Promise<Discount> {
    const discount = await this.discountRepo.findById(id);
    if (!discount) throw new NotFoundError('Discount');
    return discount;
  }

  // Verifica que el código no esté duplicado antes de crear el cupón
  async create(dto: CreateDiscountDto): Promise<Discount> {
    const existing = await this.discountRepo.findByCode(dto.code);
    if (existing) throw new ConflictError(`Discount code "${dto.code}" already exists`);

    return this.discountRepo.create({
      ...dto,
      validFrom: new Date(dto.validFrom),
      validUntil: new Date(dto.validUntil),
    });
  }

  // Al actualizar el código, verifica que el nuevo código no esté en uso por otro cupón
  async update(id: string, dto: UpdateDiscountDto): Promise<Discount> {
    const existing = await this.discountRepo.findById(id);
    if (!existing) throw new NotFoundError('Discount');

    if (dto.code && dto.code !== existing.code) {
      const taken = await this.discountRepo.findByCode(dto.code);
      if (taken) throw new ConflictError(`Discount code "${dto.code}" already exists`);
    }

    const updated = await this.discountRepo.update(id, {
      ...dto,
      validFrom: dto.validFrom ? new Date(dto.validFrom) : undefined,
      validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
    });
    return updated!;
  }

  async delete(id: string): Promise<void> {
    const deleted = await this.discountRepo.delete(id);
    if (!deleted) throw new NotFoundError('Discount');
  }

  /**
   * Valida un cupón contra el monto del pedido y calcula el descuento a aplicar.
   * Verifica en orden:
   * 1. Que el cupón exista y esté activo
   * 2. Que esté dentro del período de vigencia
   * 3. Que no haya superado el límite de usos
   * 4. Que el monto del pedido supere el mínimo requerido
   * 5. Calcula el monto del descuento según el tipo (porcentaje o fijo)
   */
  async validate(dto: ValidateDiscountDto): Promise<DiscountValidationResult> {
    const discount = await this.discountRepo.findByCode(dto.code);

    if (!discount || !discount.isActive) {
      throw new BadRequestError('Invalid or inactive discount code');
    }

    const now = new Date();
    if (now < discount.validFrom || now > discount.validUntil) {
      throw new BadRequestError('Discount code has expired or is not yet valid');
    }

    if (discount.maxUses !== null && discount.usesCount >= discount.maxUses) {
      throw new BadRequestError('Discount code has reached its maximum usage limit');
    }

    if (dto.orderAmount < discount.minOrderAmount) {
      throw new BadRequestError(
        `Minimum order amount for this discount is $${discount.minOrderAmount.toFixed(2)}`
      );
    }

    let discountAmount: number;
    if (discount.type === 'percentage') {
      discountAmount = (dto.orderAmount * discount.value) / 100;
      // Aplica el tope máximo si está configurado (ej: "10% hasta $500")
      if (discount.maxDiscountAmount !== null) {
        discountAmount = Math.min(discountAmount, discount.maxDiscountAmount);
      }
    } else {
      // Monto fijo: nunca puede superar el total del pedido
      discountAmount = Math.min(discount.value, dto.orderAmount);
    }

    return { discount, discountAmount: parseFloat(discountAmount.toFixed(2)) };
  }
}
