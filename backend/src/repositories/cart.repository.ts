import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Cart, CartItem, CartItemWithProduct, CartWithItems } from '../models/cart.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';

export class CartRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  // Obtiene el carrito del usuario o lo crea si no existe (INSERT ON CONFLICT DO UPDATE).
  // El DO UPDATE toca updated_at para que RETURNING devuelva la fila en ambos casos.
  async findOrCreateByUserId(userId: string, client?: PoolClient): Promise<Cart> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `INSERT INTO carts (user_id) VALUES ($1)
       ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
       RETURNING *`,
      [userId]
    );
    return rowToCamel<Cart>(rows[0]);
  }

  // Devuelve el carrito con todos sus ítems, el total monetario y la cantidad total de unidades.
  // Devuelve null si el usuario no tiene carrito creado.
  async findWithItemsByUserId(userId: string): Promise<CartWithItems | null> {
    const cartRes = await this.db.query(
      'SELECT * FROM carts WHERE user_id = $1',
      [userId]
    );
    if (!cartRes.rows[0]) return null;

    const cart = rowToCamel<Cart>(cartRes.rows[0]);
    const items = await this.findItemsWithProducts(cart.id);
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);

    return {
      ...cart,
      items,
      total,
      itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    };
  }

  // Devuelve los ítems del carrito junto con datos básicos del producto (nombre, precio, stock,
  // imagen principal) y el subtotal calculado (cantidad × precio).
  async findItemsWithProducts(cartId: string): Promise<CartItemWithProduct[]> {
    const { rows } = await this.db.query(
      `SELECT
         ci.*,
         p.name AS product_name,
         p.price AS product_price,
         p.stock AS product_stock,
         (SELECT url FROM product_images WHERE product_id = p.id AND is_primary = true LIMIT 1) AS product_image_url,
         (ci.quantity * p.price) AS subtotal
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.cart_id = $1
       ORDER BY ci.created_at ASC`,
      [cartId]
    );
    return rowsToCamel<CartItemWithProduct>(rows);
  }

  // Busca un ítem específico dentro de un carrito. Se usa para verificar si ya existe antes de upsert.
  async findItem(cartId: string, productId: string): Promise<CartItem | null> {
    const { rows } = await this.db.query(
      'SELECT * FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cartId, productId]
    );
    return rows[0] ? rowToCamel<CartItem>(rows[0]) : null;
  }

  // Inserta un ítem o actualiza su cantidad si ya existe (ON CONFLICT DO UPDATE).
  // La cantidad se sobreescribe (no acumula); el servicio gestiona la lógica de suma previa.
  async upsertItem(cartId: string, productId: string, quantity: number, client?: PoolClient): Promise<CartItem> {
    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
       VALUES ($1, $2, $3)
       ON CONFLICT (cart_id, product_id)
       DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = NOW()
       RETURNING *`,
      [cartId, productId, quantity]
    );
    return rowToCamel<CartItem>(rows[0]);
  }

  // Elimina un ítem del carrito. Devuelve true si se eliminó, false si no existía.
  async removeItem(cartId: string, productId: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM cart_items WHERE cart_id = $1 AND product_id = $2',
      [cartId, productId]
    );
    return (rowCount ?? 0) > 0;
  }

  // Elimina todos los ítems de un carrito. Se llama al completar un pedido para dejar el carrito vacío.
  async clearCart(cartId: string, client?: PoolClient): Promise<void> {
    const executor = client ?? this.db;
    await executor.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
  }
}
