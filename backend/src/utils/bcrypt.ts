import bcrypt from 'bcryptjs';
import { env } from '../config/env';

/**
 * Genera el hash bcrypt de una contraseña en texto plano.
 * La cantidad de rounds se configura en .env (BCRYPT_SALT_ROUNDS, por defecto 12).
 * A mayor número de rounds, más seguro pero más lento. 12 es un valor equilibrado para producción.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, env.bcryptSaltRounds);
}

/**
 * Compara una contraseña en texto plano con su hash almacenado.
 * bcrypt.compare es resistente a timing attacks, a diferencia de una comparación directa.
 */
export async function comparePassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}
