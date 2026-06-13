import { Pool } from 'pg';
import { pool } from '../config/database';
import { Review, ReviewWithUser } from '../models/review.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';

export class ReviewRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async findByProductId(productId: string, limit: number, offset: number): Promise<{ reviews: ReviewWithUser[]; total: number }> {
    const [dataRes, countRes] = await Promise.all([
      this.db.query(
        `SELECT r.*, u.first_name AS user_first_name, u.last_name AS user_last_name
         FROM reviews r
         JOIN users u ON u.id = r.user_id
         WHERE r.product_id = $1
         ORDER BY r.created_at DESC LIMIT $2 OFFSET $3`,
        [productId, limit, offset]
      ),
      this.db.query(
        'SELECT COUNT(*)::int AS total FROM reviews WHERE product_id = $1',
        [productId]
      ),
    ]);
    return {
      reviews: rowsToCamel<ReviewWithUser>(dataRes.rows),
      total: countRes.rows[0].total,
    };
  }

  async findByUserAndProduct(userId: string, productId: string): Promise<Review | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM reviews WHERE user_id = $1 AND product_id = $2',
      [userId, productId]
    );
    return rows[0] ? rowToCamel<Review>(rows[0]) : null;
  }

  async findById(id: string): Promise<Review | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM reviews WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Review>(rows[0]) : null;
  }

  async create(data: {
    userId: string;
    productId: string;
    rating: number;
    comment?: string;
    isVerifiedPurchase?: boolean;
  }): Promise<Review> {
    const { rows } = await this.db.query(
      `INSERT INTO reviews (user_id, product_id, rating, comment, is_verified_purchase)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        data.userId,
        data.productId,
        data.rating,
        data.comment ?? null,
        data.isVerifiedPurchase ?? false,
      ]
    );
    return rowToCamel<Review>(rows[0]);
  }

  async update(id: string, data: Partial<{ rating: number; comment: string | null }>): Promise<Review | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (data.rating !== undefined) { fields.push(`rating = $${idx++}`); values.push(data.rating); }
    if (data.comment !== undefined) { fields.push(`comment = $${idx++}`); values.push(data.comment); }

    if (fields.length === 0) return this.findById(id);

    fields.push('updated_at = NOW()');
    values.push(id);

    const { rows } = await this.db.query(
      `UPDATE reviews SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return rows[0] ? rowToCamel<Review>(rows[0]) : null;
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM reviews WHERE id = $1',
      [id]
    );
    return (rowCount ?? 0) > 0;
  }

  async userHasPurchasedProduct(userId: string, productId: string): Promise<boolean> {
    const { rows } = await this.db.query(
      `SELECT 1 FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.user_id = $1 AND oi.product_id = $2
         AND o.status IN ('delivered', 'shipped')
       LIMIT 1`,
      [userId, productId]
    );
    return rows.length > 0;
  }
}
