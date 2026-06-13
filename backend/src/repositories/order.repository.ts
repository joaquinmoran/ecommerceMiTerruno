import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Order, OrderItem, OrderWithItems } from '../models/order.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';
import { OrderFiltersDto } from '../dto/order.dto';

export class OrderRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  // Lista pedidos con filtros opcionales (userId, status) y paginación.
  // Ejecuta la consulta de datos y el COUNT en paralelo para mayor eficiencia.
  async findAll(filters: OrderFiltersDto): Promise<{ orders: Order[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (filters.userId) {
      conditions.push(`o.user_id = $${idx++}`);
      values.push(filters.userId);
    }

    if (filters.status) {
      conditions.push(`o.status = $${idx++}`);
      values.push(filters.status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [dataRes, countRes] = await Promise.all([
      this.db.query(
        `SELECT o.* FROM orders o ${whereClause}
         ORDER BY o.created_at DESC LIMIT $${idx++} OFFSET $${idx++}`,
        [...values, filters.limit, (filters.page - 1) * filters.limit]
      ),
      this.db.query(
        `SELECT COUNT(*)::int AS total FROM orders o ${whereClause}`,
        values
      ),
    ]);

    return {
      orders: rowsToCamel<Order>(dataRes.rows),
      total: countRes.rows[0].total,
    };
  }

  // Busca un pedido por ID. Devuelve null si no existe.
  async findById(id: string): Promise<Order | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM orders WHERE id = $1',
      [id]
    );
    return rows[0] ? rowToCamel<Order>(rows[0]) : null;
  }

  // Devuelve un pedido completo con sus ítems (incluyendo nombre del producto) y la dirección
  // de envío. Se hacen tres consultas: pedido, ítems y dirección.
  async findByIdWithItems(id: string): Promise<OrderWithItems | null> {
    const order = await this.findById(id);
    if (!order) return null;

    const { rows: itemRows } = await this.db.query(
      `SELECT oi.*, p.name AS product_name
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = $1`,
      [id]
    );

    const { rows: addrRows } = await this.db.query(
      'SELECT street, city, state, country, zip_code FROM addresses WHERE id = $1',
      [order.shippingAddressId]
    );

    return {
      ...order,
      items: rowsToCamel(itemRows),
      shippingAddress: addrRows[0] ? rowToCamel(addrRows[0]) : undefined,
    };
  }

  // Inserta un nuevo pedido con todos sus campos financieros (subtotal, descuento, envío, total).
  // Acepta PoolClient para ejecutar dentro de la transacción de creación de pedido.
  async create(
    data: {
      userId: string;
      subtotal: number;
      discountAmount: number;
      shippingCost: number;
      total: number;
      discountId?: string | null;
      shippingAddressId: string;
      billingAddressId: string;
      notes?: string;
    },
    client?: PoolClient
  ): Promise<Order> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `INSERT INTO orders
         (user_id, subtotal, discount_amount, shipping_cost, total,
          discount_id, shipping_address_id, billing_address_id, notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [
        data.userId,
        data.subtotal,
        data.discountAmount,
        data.shippingCost,
        data.total,
        data.discountId ?? null,
        data.shippingAddressId,
        data.billingAddressId,
        data.notes ?? null,
      ]
    );
    return rowToCamel<Order>(rows[0]);
  }

  // Inserta los ítems del pedido uno por uno dentro de la misma transacción.
  // El subtotal por ítem se calcula aquí (cantidad × precio unitario).
  async createItems(
    orderId: string,
    items: { productId: string; quantity: number; unitPrice: number }[],
    client?: PoolClient
  ): Promise<OrderItem[]> {
    const executor = client ?? this.db;
    const results: OrderItem[] = [];

    for (const item of items) {
      const subtotal = item.quantity * item.unitPrice;
      const { rows } = await executor.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [orderId, item.productId, item.quantity, item.unitPrice, subtotal]
      );
      results.push(rowToCamel<OrderItem>(rows[0]));
    }

    return results;
  }

  // Actualiza el estado de un pedido. Acepta PoolClient para operaciones transaccionales
  // (por ejemplo, cambiar a 'confirmed' al mismo tiempo que se registra el pago).
  async updateStatus(id: string, status: string, client?: PoolClient): Promise<Order | null> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );
    return rows[0] ? rowToCamel<Order>(rows[0]) : null;
  }

  // Devuelve los pedidos de un usuario específico. Delega en findAll reutilizando sus filtros.
  async findByUserId(userId: string, limit: number, offset: number): Promise<{ orders: Order[]; total: number }> {
    return this.findAll({ userId, page: 1, limit, status: undefined } as OrderFiltersDto & { limit: number });
  }
}
