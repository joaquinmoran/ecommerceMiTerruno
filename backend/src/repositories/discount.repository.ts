import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Discount } from '../models/discount.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';

export class DiscountRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async findAll(limit: number, offset: number): Promise<{ discounts: Discount[]; total: number }> {
    const [dataRes, countRes] = await Promise.all([
      this.db.query(
        'SELECT * FROM discounts ORDER BY created_at DESC LIMIT $1 OFFSET $2',
        [limit, offset]
      ),
      this.db.query('SELECT COUNT(*)::int AS total FROM discounts'),
    ]);
    return {
      discounts: rowsToCamel<Discount>(dataRes.rows),
      total: countRes.rows[0].total,
    };
  }

  async findById(id: string): Promise<Discount | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM discounts WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Discount>(rows[0]) : null;
  }

  async findByCode(code: string): Promise<Discount | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM discounts WHERE code = $1',
      [code.toUpperCase()]
    );
    return rows[0] ? rowToCamel<Discount>(rows[0]) : null;
  }

  async create(data: {
    code: string;
    description?: string;
    type: string;
    value: number;
    minOrderAmount: number;
    maxDiscountAmount?: number | null;
    maxUses?: number | null;
    validFrom: Date;
    validUntil: Date;
    isActive: boolean;
  }): Promise<Discount> {
    const { rows } = await this.db.query(
      `INSERT INTO discounts
         (code, description, type, value, min_order_amount, max_discount_amount,
          max_uses, valid_from, valid_until, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [
        data.code.toUpperCase(),
        data.description ?? null,
        data.type,
        data.value,
        data.minOrderAmount,
        data.maxDiscountAmount ?? null,
        data.maxUses ?? null,
        data.validFrom,
        data.validUntil,
        data.isActive,
      ]
    );
    return rowToCamel<Discount>(rows[0]);
  }

  async update(id: string, data: Partial<{
    code: string;
    description: string | null;
    type: string;
    value: number;
    minOrderAmount: number;
    maxDiscountAmount: number | null;
    maxUses: number | null;
    validFrom: Date;
    validUntil: Date;
    isActive: boolean;
  }>): Promise<Discount | null> {
    const fieldMap: Record<string, string> = {
      code: 'code',
      description: 'description',
      type: 'type',
      value: 'value',
      minOrderAmount: 'min_order_amount',
      maxDiscountAmount: 'max_discount_amount',
      maxUses: 'max_uses',
      validFrom: 'valid_from',
      validUntil: 'valid_until',
      isActive: 'is_active',
    };

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && fieldMap[key]) {
        fields.push(`${fieldMap[key]} = $${idx++}`);
        values.push(key === 'code' ? String(value).toUpperCase() : value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.db.query(
      `UPDATE discounts SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return rows[0] ? rowToCamel<Discount>(rows[0]) : null;
  }

  async incrementUsesCount(id: string, client?: PoolClient): Promise<void> {
    const executor = client ?? this.db;
    await executor.query(
      'UPDATE discounts SET uses_count = uses_count + 1, updated_at = NOW() WHERE id = $1',
      [id]
    );
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM discounts WHERE id = $1',
      [id]
    );
    return (rowCount ?? 0) > 0;
  }
}
