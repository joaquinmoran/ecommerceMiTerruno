import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Address } from '../models/address.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';
import { CreateAddressDto } from '../dto/address.dto';

export class AddressRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async findByUserId(userId: string): Promise<Address[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [userId]
    );
    return rowsToCamel<Address>(rows);
  }

  async findById(id: string): Promise<Address | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM addresses WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Address>(rows[0]) : null;
  }

  async findByIdAndUserId(id: string, userId: string): Promise<Address | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM addresses WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return rows[0] ? rowToCamel<Address>(rows[0]) : null;
  }

  async create(userId: string, data: CreateAddressDto, client?: PoolClient): Promise<Address> {
    const executor = client ?? this.db;

    if (data.isDefault) {
      await executor.query(
        'UPDATE addresses SET is_default = false WHERE user_id = $1',
        [userId]
      );
    }

    const { rows } = await executor.query(
      `INSERT INTO addresses (user_id, label, street, city, state, country, zip_code, is_default)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [
        userId,
        data.label ?? null,
        data.street,
        data.city,
        data.state ?? null,
        data.country,
        data.zipCode ?? null,
        data.isDefault ?? false,
      ]
    );
    return rowToCamel<Address>(rows[0]);
  }

  async update(id: string, userId: string, data: Partial<CreateAddressDto>, client?: PoolClient): Promise<Address | null> {
    const executor = client ?? this.db;

    if (data.isDefault) {
      await executor.query(
        'UPDATE addresses SET is_default = false WHERE user_id = $1',
        [userId]
      );
    }

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    const fieldMap: Record<string, string> = {
      label: 'label',
      street: 'street',
      city: 'city',
      state: 'state',
      country: 'country',
      zipCode: 'zip_code',
      isDefault: 'is_default',
    };

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && fieldMap[key]) {
        fields.push(`${fieldMap[key]} = $${idx++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    values.push(id, userId);
    const { rows } = await executor.query(
      `UPDATE addresses SET ${fields.join(', ')} WHERE id = $${idx++} AND user_id = $${idx} RETURNING *`,
      values
    );
    return rows[0] ? rowToCamel<Address>(rows[0]) : null;
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM addresses WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
    return (rowCount ?? 0) > 0;
  }

  async setDefault(id: string, userId: string): Promise<void> {
    await this.db.query('UPDATE addresses SET is_default = false WHERE user_id = $1', [userId]);
    await this.db.query(
      'UPDATE addresses SET is_default = true WHERE id = $1 AND user_id = $2',
      [id, userId]
    );
  }
}
