import { z } from 'zod';

// DTO que un usuario usa para actualizar sus propios datos de perfil (sin poder cambiar el rol)
export const UpdateUserDto = z.object({
  firstName: z.string().min(1).max(100).trim().optional(),
  lastName: z.string().min(1).max(100).trim().optional(),
  phone: z.string().max(20).trim().nullable().optional(),
});

// DTO para que el usuario cambie su propia contraseña, requiere confirmar la actual
export const ChangePasswordDto = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8)
    .regex(/[A-Z]/, 'Must contain an uppercase letter')
    .regex(/[0-9]/, 'Must contain a number'),
});

// DTO exclusivo del administrador: extiende UpdateUserDto permitiendo cambiar rol y estado de la cuenta
export const AdminUpdateUserDto = UpdateUserDto.extend({
  role: z.enum(['admin', 'customer']).optional(),
  isActive: z.boolean().optional(),
});

export type UpdateUserDto = z.infer<typeof UpdateUserDto>;
export type ChangePasswordDto = z.infer<typeof ChangePasswordDto>;
export type AdminUpdateUserDto = z.infer<typeof AdminUpdateUserDto>;
