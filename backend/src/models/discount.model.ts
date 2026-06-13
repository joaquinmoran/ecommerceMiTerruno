// Tipo de descuento: 'percentage' aplica un porcentaje; 'fixed' descuenta un monto fijo
export type DiscountType = 'percentage' | 'fixed';

/**
 * Representa un cupón de descuento.
 * Un cupón puede tener límite de usos (maxUses), monto mínimo de compra (minOrderAmount)
 * y para los descuentos porcentuales, un tope máximo de descuento (maxDiscountAmount).
 */
export interface Discount {
  id: string;
  code: string;              // Código que ingresa el cliente, siempre en mayúsculas
  description: string | null;
  type: DiscountType;
  value: number;             // Porcentaje (0-100) o monto fijo según el tipo
  minOrderAmount: number;    // Monto mínimo del pedido para poder aplicar el cupón
  maxDiscountAmount: number | null; // Tope del descuento en cupones porcentuales (null = sin tope)
  maxUses: number | null;    // Cantidad máxima de veces que puede usarse (null = ilimitado)
  usesCount: number;         // Contador de usos acumulados hasta el momento
  validFrom: Date;           // Fecha de inicio de vigencia
  validUntil: Date;          // Fecha de vencimiento
  isActive: boolean;         // Permite desactivar el cupón sin eliminarlo
  createdAt: Date;
  updatedAt: Date;
}
