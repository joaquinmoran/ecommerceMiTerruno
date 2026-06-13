/**
 * Representa una dirección postal perteneciente a un usuario.
 * Un usuario puede tener múltiples direcciones; solo una puede ser la predeterminada (isDefault).
 * Las direcciones se usan tanto para envío como para facturación en los pedidos.
 */
export interface Address {
  id: string;
  userId: string;
  label: string | null;   // Etiqueta opcional, por ejemplo: 'Casa', 'Trabajo'
  street: string;
  city: string;
  state: string | null;   // Provincia/estado (opcional según el país)
  country: string;
  zipCode: string | null;
  isDefault: boolean;     // Si es true, se propone automáticamente al crear un pedido
  createdAt: Date;
}
