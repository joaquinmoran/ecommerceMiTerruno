import { Request, Response, NextFunction } from 'express';
import { AddressService } from '../services/address.service';
import { CreateAddressDto, UpdateAddressDto } from '../dto/address.dto';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/api-response';

const addressService = new AddressService();

// Devuelve todas las direcciones del usuario autenticado, ordenadas con la predeterminada primero.
export async function getMyAddresses(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const addresses = await addressService.getMyAddresses(req.user!.sub);
    sendSuccess(res, addresses);
  } catch (err) {
    next(err);
  }
}

// Crea una nueva dirección para el usuario autenticado. Si isDefault es true, desmarca las demás.
export async function createAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateAddressDto.parse(req.body);
    const address = await addressService.createAddress(req.user!.sub, dto);
    sendCreated(res, address);
  } catch (err) {
    next(err);
  }
}

// Actualiza una dirección existente. Verifica que pertenezca al usuario autenticado antes de modificar.
export async function updateAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateAddressDto.parse(req.body);
    const address = await addressService.updateAddress(req.params.id, req.user!.sub, dto);
    sendSuccess(res, address);
  } catch (err) {
    next(err);
  }
}

// Elimina una dirección. Verifica que pertenezca al usuario autenticado antes de eliminar.
export async function deleteAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await addressService.deleteAddress(req.params.id, req.user!.sub);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}

// Marca una dirección como predeterminada y desmarca todas las demás del mismo usuario.
export async function setDefaultAddress(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await addressService.setDefaultAddress(req.params.id, req.user!.sub);
    sendSuccess(res, { message: 'Default address updated' });
  } catch (err) {
    next(err);
  }
}
