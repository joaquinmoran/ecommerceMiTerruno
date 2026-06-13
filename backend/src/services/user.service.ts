import { UserRepository } from '../repositories/user.repository';
import { UpdateUserDto, ChangePasswordDto, AdminUpdateUserDto } from '../dto/user.dto';
import { hashPassword, comparePassword } from '../utils/bcrypt';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { PublicUser } from '../models/user.model';
import { buildMeta, parsePagination } from '../utils/pagination';

/**
 * Servicio de gestión de usuarios.
 * Separa las operaciones que puede hacer el propio usuario (getMe, updateMe, changePassword)
 * de las que son exclusivas del administrador (getAllUsers, adminUpdateUser, deleteUser).
 * En todos los métodos se elimina el passwordHash antes de devolver datos al llamador.
 */
export class UserService {
  constructor(private userRepo = new UserRepository()) {}

  // Devuelve el perfil del usuario autenticado sin el hash de contraseña
  async getMe(userId: string): Promise<PublicUser> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');
    const { passwordHash: _, ...pub } = user;
    return pub;
  }

  // Listado paginado de todos los usuarios (solo para administradores)
  async getAllUsers(page: unknown, limit: unknown) {
    const pagination = parsePagination(page, limit);
    const { users, total } = await this.userRepo.findAll(pagination.limit, pagination.offset);
    return { users, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  // Busca un usuario por ID (solo para administradores)
  async getUserById(id: string): Promise<PublicUser> {
    const user = await this.userRepo.findById(id);
    if (!user) throw new NotFoundError('User');
    const { passwordHash: _, ...pub } = user;
    return pub;
  }

  // Permite al usuario autenticado actualizar sus datos de perfil (nombre y teléfono)
  async updateMe(userId: string, dto: UpdateUserDto): Promise<PublicUser> {
    const updated = await this.userRepo.update(userId, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone ?? undefined,
    });
    if (!updated) throw new NotFoundError('User');
    const { passwordHash: _, ...pub } = updated;
    return pub;
  }

  /**
   * Permite al usuario cambiar su propia contraseña.
   * Requiere confirmar la contraseña actual para prevenir cambios no autorizados
   * si la sesión fue comprometida.
   */
  async changePassword(userId: string, dto: ChangePasswordDto): Promise<void> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFoundError('User');

    const match = await comparePassword(dto.currentPassword, user.passwordHash);
    if (!match) throw new BadRequestError('Current password is incorrect');

    const newHash = await hashPassword(dto.newPassword);
    await this.userRepo.update(userId, { passwordHash: newHash });
  }

  /**
   * Permite al administrador modificar datos de cualquier usuario,
   * incluyendo rol e isActive (campos que el usuario no puede tocarse a sí mismo).
   */
  async adminUpdateUser(targetId: string, dto: AdminUpdateUserDto): Promise<PublicUser> {
    const updated = await this.userRepo.update(targetId, {
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone ?? undefined,
      role: dto.role,
      isActive: dto.isActive,
    });
    if (!updated) throw new NotFoundError('User');
    const { passwordHash: _, ...pub } = updated;
    return pub;
  }

  /**
   * Elimina permanentemente un usuario de la base de datos.
   * Se impide que el administrador se elimine a sí mismo para evitar quedar
   * sin ningún admin activo por accidente.
   */
  async deleteUser(targetId: string, requesterId: string): Promise<void> {
    if (targetId === requesterId) throw new ForbiddenError('Cannot delete your own account');
    const deleted = await this.userRepo.delete(targetId);
    if (!deleted) throw new NotFoundError('User');
  }
}
