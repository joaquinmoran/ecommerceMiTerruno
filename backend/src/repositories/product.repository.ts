import { Pool, PoolClient } from 'pg';
import { pool } from '../config/database';
import { Product, ProductImage, ProductWithDetails } from '../models/product.model';
import { rowToCamel, rowsToCamel } from '../utils/case-converter';
import { ProductFiltersDto } from '../dto/product.dto';

/**
 * Repositorio de productos.
 * Contiene las consultas SQL más complejas del sistema: el listado con filtros dinámicos,
 * joins con categorías y reseñas, y el UPDATE dinámico que solo modifica los campos enviados.
 */
export class ProductRepository {
  private db: Pool;

  constructor(db: Pool = pool) {
    this.db = db;
  }

  /**
   * Lista productos con filtros opcionales, paginación y ordenamiento.
   * Construye la cláusula WHERE dinámicamente: solo agrega condiciones para los filtros
   * que tienen valor, usando parámetros numerados ($1, $2...) para evitar SQL injection.
   * Ejecuta en paralelo la consulta de datos y la consulta de conteo total.
   */
  async findAll(filters: ProductFiltersDto): Promise<{ products: ProductWithDetails[]; total: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    if (filters.isActive !== undefined) {
      conditions.push(`p.is_active = $${idx++}`);
      values.push(filters.isActive);
    } else {
      conditions.push(`p.is_active = true`);
    }

    if (filters.search) {
      conditions.push(
        `(p.name ILIKE $${idx} OR p.description ILIKE $${idx} OR p.winery ILIKE $${idx})`
      );
      values.push(`%${filters.search}%`);
      idx++;
    }

    if (filters.categoryId) {
      conditions.push(`p.category_id = $${idx++}`);
      values.push(filters.categoryId);
    }

    if (filters.minPrice !== undefined) {
      conditions.push(`p.price >= $${idx++}`);
      values.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      conditions.push(`p.price <= $${idx++}`);
      values.push(filters.maxPrice);
    }

    if (filters.country) {
      conditions.push(`p.country ILIKE $${idx++}`);
      values.push(`%${filters.country}%`);
    }

    if (filters.region) {
      conditions.push(`p.region ILIKE $${idx++}`);
      values.push(`%${filters.region}%`);
    }

    if (filters.winery) {
      conditions.push(`p.winery ILIKE $${idx++}`);
      values.push(`%${filters.winery}%`);
    }

    if (filters.vintageYear) {
      conditions.push(`p.vintage_year = $${idx++}`);
      values.push(filters.vintageYear);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sortColumnMap: Record<string, string> = {
      price: 'p.price',
      name: 'p.name',
      createdAt: 'p.created_at',
      vintageYear: 'p.vintage_year',
    };

    const sortCol = sortColumnMap[filters.sortBy] ?? 'p.created_at';
    const sortDir = filters.sortOrder === 'asc' ? 'ASC' : 'DESC';

    const dataQuery = `
      SELECT
        p.*,
        c.name AS category_name,
        (SELECT url FROM product_images WHERE product_id = p.id AND is_primary = true LIMIT 1) AS primary_image_url,
        ROUND(AVG(r.rating)::numeric, 1) AS average_rating,
        COUNT(r.id)::int AS review_count
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN reviews r ON r.product_id = p.id
      ${whereClause}
      GROUP BY p.id, c.name
      ORDER BY ${sortCol} ${sortDir}
      LIMIT $${idx++} OFFSET $${idx++}
    `;

    const countQuery = `
      SELECT COUNT(DISTINCT p.id)::int AS total
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      ${whereClause}
    `;

    const dataValues = [...values, filters.limit, (filters.page - 1) * filters.limit];
    const [dataRes, countRes] = await Promise.all([
      this.db.query(dataQuery, dataValues),
      this.db.query(countQuery, values),
    ]);

    return {
      products: rowsToCamel<ProductWithDetails>(dataRes.rows),
      total: countRes.rows[0].total,
    };
  }

  async findById(id: string): Promise<ProductWithDetails | null> {
    const { rows } = await this.db.query(
      `SELECT
         p.*,
         c.name AS category_name,
         ROUND(AVG(r.rating)::numeric, 1) AS average_rating,
         COUNT(r.id)::int AS review_count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN reviews r ON r.product_id = p.id
       WHERE p.id = $1
       GROUP BY p.id, c.name`,
      [id]
    );
    return rows[0] ? rowToCamel<ProductWithDetails>(rows[0]) : null;
  }

  async findByIdWithImages(id: string): Promise<ProductWithDetails | null> {
    const product = await this.findById(id);
    if (!product) return null;
    const images = await this.findImages(id);
    return { ...product, images };
  }

  async findImages(productId: string): Promise<ProductImage[]> {
    const { rows } = await this.db.query(
      'SELECT * FROM product_images WHERE product_id = $1 ORDER BY sort_order ASC, is_primary DESC',
      [productId]
    );
    return rowsToCamel<ProductImage>(rows);
  }

  async create(data: {
    name: string;
    description?: string;
    price: number;
    stock: number;
    categoryId?: string | null;
    sku?: string;
    winery?: string;
    grapeVariety?: string;
    region?: string;
    country?: string;
    vintageYear?: number;
    alcoholContent?: number;
    volumeMl?: number;
    isActive?: boolean;
  }): Promise<Product> {
    const { rows } = await this.db.query(
      `INSERT INTO products
         (name, description, price, stock, category_id, sku, winery, grape_variety,
          region, country, vintage_year, alcohol_content, volume_ml, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING *`,
      [
        data.name,
        data.description ?? null,
        data.price,
        data.stock ?? 0,
        data.categoryId ?? null,
        data.sku ?? null,
        data.winery ?? null,
        data.grapeVariety ?? null,
        data.region ?? null,
        data.country ?? null,
        data.vintageYear ?? null,
        data.alcoholContent ?? null,
        data.volumeMl ?? 750,
        data.isActive ?? true,
      ]
    );
    return rowToCamel<Product>(rows[0]);
  }

  async update(id: string, data: Partial<{
    name: string;
    description: string | null;
    price: number;
    stock: number;
    categoryId: string | null;
    sku: string | null;
    winery: string | null;
    grapeVariety: string | null;
    region: string | null;
    country: string | null;
    vintageYear: number | null;
    alcoholContent: number | null;
    volumeMl: number;
    isActive: boolean;
  }>, client?: PoolClient): Promise<Product | null> {
    const fieldMap: Record<string, string> = {
      name: 'name',
      description: 'description',
      price: 'price',
      stock: 'stock',
      categoryId: 'category_id',
      sku: 'sku',
      winery: 'winery',
      grapeVariety: 'grape_variety',
      region: 'region',
      country: 'country',
      vintageYear: 'vintage_year',
      alcoholContent: 'alcohol_content',
      volumeMl: 'volume_ml',
      isActive: 'is_active',
    };

    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;

    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined && fieldMap[key]) {
        fields.push(`${fieldMap[key]} = $${idx++}`);
        values.push(value);
      }
    }

    if (fields.length === 0) return this.findById(id);

    fields.push(`updated_at = NOW()`);
    values.push(id);

    const executor = client ?? this.db;
    const { rows } = await executor.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${idx} RETURNING *`,
      values
    );
    return rows[0] ? rowToCamel<Product>(rows[0]) : null;
  }

  /**
   * Modifica el stock aplicando un delta (positivo = incremento, negativo = decremento).
   * La condición "AND stock + $1 >= 0" en SQL impide que el stock baje de cero:
   * si no hay suficiente stock, la query no actualiza ninguna fila y devuelve false.
   * Esto se usa tanto en la creación de pedidos (delta negativo) como en la cancelación (delta positivo).
   */
  async updateStock(id: string, delta: number, client?: PoolClient): Promise<boolean> {
    const executor = client ?? this.db;
    const { rowCount } = await executor.query(
      'UPDATE products SET stock = stock + $1, updated_at = NOW() WHERE id = $2 AND stock + $1 >= 0',
      [delta, id]
    );
    return (rowCount ?? 0) > 0;
  }

  async delete(id: string): Promise<boolean> {
    const { rowCount } = await this.db.query(
      'DELETE FROM products WHERE id = $1',
      [id]
    );
    return (rowCount ?? 0) > 0;
  }

  /**
   * Agrega una imagen al producto.
   * Si la imagen es marcada como principal (isPrimary), desmarca primero todas
   * las demás imágenes del producto para garantizar que solo haya una principal.
   */
  async addImage(data: {
    productId: string;
    url: string;
    altText?: string;
    isPrimary?: boolean;
    sortOrder?: number;
  }): Promise<ProductImage> {
    if (data.isPrimary) {
      await this.db.query(
        'UPDATE product_images SET is_primary = false WHERE product_id = $1',
        [data.productId]
      );
    }
    const { rows } = await this.db.query(
      `INSERT INTO product_images (product_id, url, alt_text, is_primary, sort_order)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [data.productId, data.url, data.altText ?? null, data.isPrimary ?? false, data.sortOrder ?? 0]
    );
    return rowToCamel<ProductImage>(rows[0]);
  }

  async skuExists(sku: string, excludeId?: string): Promise<boolean> {
    const q = excludeId
      ? 'SELECT 1 FROM products WHERE sku = $1 AND id != $2'
      : 'SELECT 1 FROM products WHERE sku = $1';
    const params = excludeId ? [sku, excludeId] : [sku];
    const { rows } = await this.db.query(q, params);
    return rows.length > 0;
  }
}
