import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Payment, PaymentMethod, PaymentStatus } from '../models/payment.model';
import { rowToCamel } from '../utils/case-converter';

export class PaymentRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  async findById(id: string): Promise<Payment | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM payments WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Payment>(rows[0]) : null;
  }

  async findByOrderId(orderId: string): Promise<Payment | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM payments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1',
      [orderId]
    );
    return rows[0] ? rowToCamel<Payment>(rows[0]) : null;
  }

  async create(
    data: {
      orderId: string;
      method: PaymentMethod;
      amount: number;
    },
    client?: PoolClient
  ): Promise<Payment> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `INSERT INTO payments (order_id, method, status, amount)
       VALUES ($1, $2, 'pending', $3) RETURNING *`,
      [data.orderId, data.method, data.amount]
    );
    return rowToCamel<Payment>(rows[0]);
  }

  async updateStatus(
    id: string,
    status: PaymentStatus,
    transactionId?: string,
    gatewayResponse?: Record<string, unknown>,
    client?: PoolClient
  ): Promise<Payment | null> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `UPDATE payments
       SET status = $1, transaction_id = $2, gateway_response = $3, updated_at = NOW()
       WHERE id = $4 RETURNING *`,
      [status, transactionId ?? null, gatewayResponse ? JSON.stringify(gatewayResponse) : null, id]
    );
    return rows[0] ? rowToCamel<Payment>(rows[0]) : null;
  }
}
