import { Pool } from 'pg';
import { pool } from '../config/database';
import { RefreshToken } from '../models/refresh-token.model';
import { rowToCamel } from '../utils/case-converter';

export class RefreshTokenRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async create(userId: string, token: string, expiresAt: Date): Promise<RefreshToken> {
    const { rows } = await this.db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3) RETURNING *`,
      [userId, token, expiresAt]
    );
    return rowToCamel<RefreshToken>(rows[0]);
  }

  async findByToken(token: string): Promise<RefreshToken | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
      [token]
    );
    return rows[0] ? rowToCamel<RefreshToken>(rows[0]) : null;
  }

  async deleteByToken(token: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM refresh_tokens WHERE token = $1',
      [token]
    );
    return (rowCount ?? 0) > 0;
  }

  async deleteAllByUserId(userId: string): Promise<void> {
    await this.db.query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]);
  }

  async deleteExpired(): Promise<void> {
    await this.db.query('DELETE FROM refresh_tokens WHERE expires_at <= NOW()');
  }
}
