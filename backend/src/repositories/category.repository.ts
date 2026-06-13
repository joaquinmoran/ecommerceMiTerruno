import { Pool } from 'pg';
import { pool } from '../config/database';
import { Category } from '../models/category.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';
import { toSlug } from '../utils/slug';

export class CategoryRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async findAll(): Promise<Category[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM categories ORDER BY name ASC'
    );
    return rowsToCamel<Category>(rows);
  }

  async findById(id: string): Promise<Category | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM categories WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Category>(rows[0]) : null;
  }

  async findBySlug(slug: string): Promise<Category | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM categories WHERE slug = $1',
      [slug]
    );
    return rows[0] ? rowToCamel<Category>(rows[0]) : null;
  }

  async create(data: {
    name: string;
    description?: string;
    parentId?: string | null;
  }): Promise<Category> {
    const slug = toSlug(data.name);
    const { rows } = await this.db.query(
      `INSERT INTO categories (name, description, slug, parent_id)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [data.name, data.description ?? null, slug, data.parentId ?? null]
    );
    return rowToCamel<Category>(rows[0]);
  }

  async update(id: string, data: Partial<{
    name: string;
    description: string | null;
    parentId: string | null;
  }>): Promise<Category | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${idx++}`, `slug = $${idx++}`);
      values.push(data.name, toSlug(data.name));
    }
    if (data.description !== undefined) {
      fields.push(`description = $${idx++}`);
      values.push(data.description);
    }
    if (data.parentId !== undefined) {
      fields.push(`parent_id = $${idx++}`);
      values.push(data.parentId);
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const { rows } = await this.db.query(
      `UPDATE categories SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return rows[0] ? rowToCamel<Category>(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM categories WHERE id = $1',
      [id]
    );
    return (rowCount ?? 0) > 0;
  }

  async slugExists(slug: string, excludeId?: string): Promise<boolean> {
    const q = excludeId
      ? 'SELECT 1 FROM categories WHERE slug = $1 AND id != $2'
      : 'SELECT 1 FROM categories WHERE slug = $1';
    const params = excludeId ? [slug, excludeId] : [slug];
    const { rows } = await this.db.query(q, params);
    return rows.length > 0;
  }
}
