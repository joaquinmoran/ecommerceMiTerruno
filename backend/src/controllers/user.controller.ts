import { Request, Response, NextFunction } from 'express';
import { UserService } from '../services/user.service';
import { UpdateUserDto, ChangePasswordDto, AdminUpdateUserDto } from '../dto/user.dto';
import { sendSuccess, sendNoContent } from '../utils/api-response';

const userService = new UserService();

// Devuelve el perfil del usuario autenticado (sin passwordHash). El ID se extrae del JWT.
export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.getMe(req.user!.sub);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

// Permite al usuario actualizar su propio nombre y teléfono. No puede cambiar email ni rol.
export async function updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateUserDto.parse(req.body);
    const user = await userService.updateMe(req.user!.sub, dto);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

// Cambia la contraseña del usuario autenticado. Requiere confirmar la contraseña actual.
export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = ChangePasswordDto.parse(req.body);
    await userService.changePassword(req.user!.sub, dto);
    sendSuccess(res, { message: 'Password updated successfully' });
  } catch (err) {
    next(err);
  }
}

// Lista todos los usuarios con paginación. Solo accesible para administradores.
export async function getAllUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await userService.getAllUsers(req.query.page, req.query.limit);
    sendSuccess(res, result.users, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

// Devuelve el perfil de un usuario específico por su ID. Solo accesible para administradores.
export async function getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const user = await userService.getUserById(req.params.id);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

// Permite al administrador modificar cualquier campo de un usuario, incluyendo rol e isActive.
export async function adminUpdateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = AdminUpdateUserDto.parse(req.body);
    const user = await userService.adminUpdateUser(req.params.id, dto);
    sendSuccess(res, user);
  } catch (err) {
    next(err);
  }
}

// Elimina un usuario permanentemente. El admin no puede eliminarse a sí mismo.
export async function deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await userService.deleteUser(req.params.id, req.user!.sub);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
