// Roles disponibles en el sistema. 'admin' tiene acceso total; 'customer' solo puede operar su propia cuenta.
export type UserRole = 'admin' | 'customer';

/**
 * Representa un usuario registrado en el sistema.
 * El campo passwordHash NUNCA se incluye en respuestas HTTP; se usa únicamente
 * de forma interna para verificar credenciales.
 */
export interface User {
  id: string;
  email: string;
  passwordHash: string; // Hash bcrypt de la contraseña, nunca se devuelve al cliente
  firstName: string;
  lastName: string;
  phone: string | null;
  role: UserRole;       // Determina los permisos del usuario en la API
  isActive: boolean;    // Permite suspender una cuenta sin eliminarla de la BD
  createdAt: Date;
  updatedAt: Date;
}

// Versión del usuario sin el hash de contraseña, usada en todas las respuestas HTTP
export type PublicUser = Omit<User, 'passwordHash'>;
