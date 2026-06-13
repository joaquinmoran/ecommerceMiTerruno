import { AddressRepository } from '../repositories/address.repository';
import { CreateAddressDto, UpdateAddressDto } from '../dto/address.dto';
import { Address } from '../models/address.model';
import { NotFoundError, ForbiddenError } from '../utils/errors';

/**
 * Servicio de direcciones postales.
 * Todos los métodos de modificación pasan primero por assertOwnership(),
 * que garantiza que solo el dueño de la dirección pueda editarla o eliminarla.
 */
export class AddressService {
  constructor(private addressRepo = new AddressRepository()) {}

  // Devuelve todas las direcciones del usuario, ordenadas con la predeterminada primero
  async getMyAddresses(userId: string): Promise<Address[]> {
    return this.addressRepo.findByUserId(userId);
  }

  /**
   * Crea una nueva dirección para el usuario autenticado.
   * Si isDefault es true, el repositorio desmarca automáticamente las otras direcciones del usuario.
   */
  async createAddress(userId: string, dto: CreateAddressDto): Promise<Address> {
    return this.addressRepo.create(userId, dto);
  }

  /**
   * Actualiza una dirección existente.
   * Verifica la propiedad antes de modificar para impedir que un usuario
   * edite direcciones de otro.
   */
  async updateAddress(id: string, userId: string, dto: UpdateAddressDto): Promise<Address> {
    await this.assertOwnership(id, userId);
    const updated = await this.addressRepo.update(id, userId, dto);
    if (!updated) throw new NotFoundError('Address');
    return updated;
  }

  // Elimina una dirección. Verifica propiedad antes de proceder.
  async deleteAddress(id: string, userId: string): Promise<void> {
    await this.assertOwnership(id, userId);
    await this.addressRepo.delete(id, userId);
  }

  /**
   * Marca una dirección como predeterminada y desmarca las demás del mismo usuario.
   * La dirección predeterminada se propone automáticamente al crear pedidos.
   */
  async setDefaultAddress(id: string, userId: string): Promise<void> {
    await this.assertOwnership(id, userId);
    await this.addressRepo.setDefault(id, userId);
  }

  /**
   * Verifica que la dirección exista y pertenezca al usuario dado.
   * Se usa como guard antes de cualquier operación de escritura sobre una dirección.
   */
  private async assertOwnership(id: string, userId: string): Promise<void> {
    const address = await this.addressRepo.findById(id);
    if (!address) throw new NotFoundError('Address');
    if (address.userId !== userId) throw new ForbiddenError('Address does not belong to you');
  }
}
