import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { User, PublicUser, UserRole } from '../models/user.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';

export class UserRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  // Busca un usuario por su ID. Devuelve null si no existe.
  async findById(id: string): Promise<User | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<User>(rows[0]) : null;
  }

  // Busca un usuario por email (normalizado a minúsculas). Se usa en el flujo de login.
  async findByEmail(email: string): Promise<User | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    return rows[0] ? rowToCamel<User>(rows[0]) : null;
  }

  // Lista todos los usuarios paginados, excluyendo el passwordHash. Ejecuta data y count en paralelo.
  async findAll(limit: number, offset: number): Promise<{ users: PublicUser[]; total: number }> {
    const [dataRes, countRes] = await Promise.all([
      this.db.query(
        `SELECT id, email, first_name, last_name, phone, role, is_active, created_at, updated_at
         FROM users ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
        [limit, offset]
      ),
      this.db.query('SELECT COUNT(*)::int AS total FROM users'),
    ]);
    return {
      users: rowsToCamel<PublicUser>(dataRes.rows),
      total: countRes.rows[0].total,
    };
  }

  // Inserta un nuevo usuario. El email se normaliza a minúsculas; el rol por defecto es 'customer'.
  async create(data: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    phone?: string;
    role?: UserRole;
  }): Promise<User> {
    const { rows } = await this.db.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, role)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        data.email.toLowerCase(),
        data.passwordHash,
        data.firstName,
        data.lastName,
        data.phone ?? null,
        data.role ?? 'customer',
      ]
    );
    return rowToCamel<User>(rows[0]);
  }

  // Actualiza solo los campos provistos (actualización parcial dinámica via fieldMap).
  // Acepta un PoolClient opcional para ejecutar dentro de una transacción existente.
  async update(
    id: string,
    data: Partial<{
      firstName: string;
      lastName: string;
      phone: string | null;
      role: UserRole;
      isActive: boolean;
      passwordHash: string;
    }>,
    client?: PoolClient
  ): Promise<User | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const fieldMap: Record<string, string> = {
      firstName: 'first_name',
      lastName: 'last_name',
      phone: 'phone',
      role: 'role',
      isActive: 'is_active',
      passwordHash: 'password_hash',
    };

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && fieldMap[key]) {
        fields.push(`${fieldMap[key]} = $${idx++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const q = `UPDATE users SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`;
    const executor = client ?? this.db;
    const { rows } = await executor.query(q, values);
    return rows[0] ? rowToCamel<User>(rows[0]) : null;
  }

  // Elimina un usuario por ID. Devuelve true si se eliminó, false si no existía.
  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query('DELETE FROM users WHERE id = $1', [id]);
    return (rowCount ?? 0) > 0;
  }

  // Verifica si ya existe un usuario con ese email. Se usa antes de registrar un nuevo usuario.
  async emailExists(email: string): Promise<boolean> {
    const { rows } = await this.db.query(
      'SELECT 1 FROM users WHERE email = $1',
      [email.toLowerCase()]
    );
    return rows.length > 0;
  }
}
