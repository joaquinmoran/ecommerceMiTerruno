import { ProductRepository } from '../repositories/product.repository';
import { CategoryRepository } from '../repositories/category.repository';
import { CreateProductDto, UpdateProductDto, UpdateStockDto, ProductFiltersDto } from '../dto/product.dto';
import { ProductWithDetails } from '../models/product.model';
import { NotFoundError, ConflictError } from '../utils/errors';
import { buildMeta } from '../utils/pagination';

/**
 * Servicio del catálogo de productos (vinos).
 * Coordina las validaciones de negocio antes de delegar las operaciones SQL al repositorio.
 * Las respuestas siempre incluyen imágenes y datos calculados (rating, reseñas) mediante
 * findByIdWithImages(), que ejecuta consultas adicionales al repositorio.
 */
export class ProductService {
  constructor(
    private productRepo = new ProductRepository(),
    private categoryRepo = new CategoryRepository()
  ) {}

  /**
   * Devuelve el catálogo paginado aplicando los filtros opcionales.
   * Los filtros se validan previamente con ProductFiltersDto (Zod) en el controlador.
   */
  async getAll(filters: ProductFiltersDto) {
    const { products, total } = await this.productRepo.findAll(filters);
    return {
      products,
      meta: buildMeta(filters.page, filters.limit, total),
    };
  }

  /**
   * Devuelve un producto con sus imágenes, categoría y métricas de reseñas.
   * Lanza NotFoundError si el producto no existe o no está en el catálogo.
   */
  async getById(id: string): Promise<ProductWithDetails> {
    const product = await this.productRepo.findByIdWithImages(id);
    if (!product) throw new NotFoundError('Product');
    return product;
  }

  /**
   * Crea un nuevo producto en el catálogo.
   * Verifica que el SKU no esté duplicado (si se proveyó) y que la categoría exista.
   * Devuelve el producto completo con imágenes cargadas (vacías al momento de la creación).
   */
  async create(dto: CreateProductDto): Promise<ProductWithDetails> {
    if (dto.sku) {
      const skuTaken = await this.productRepo.skuExists(dto.sku);
      if (skuTaken) throw new ConflictError(`SKU "${dto.sku}" already in use`);
    }

    if (dto.categoryId) {
      const cat = await this.categoryRepo.findById(dto.categoryId);
      if (!cat) throw new NotFoundError('Category');
    }

    const product = await this.productRepo.create(dto);
    // Se vuelve a buscar para obtener la versión completa (con joins de categoría y reseñas)
    const full = await this.productRepo.findByIdWithImages(product.id);
    return full!;
  }

  /**
   * Actualiza los datos de un producto existente (actualización parcial).
   * Si se cambia el SKU, verifica que el nuevo no colisione con otro producto.
   * Si se cambia la categoría, verifica que la nueva exista.
   */
  async update(id: string, dto: UpdateProductDto): Promise<ProductWithDetails> {
    const existing = await this.productRepo.findById(id);
    if (!existing) throw new NotFoundError('Product');

    if (dto.sku) {
      // excludeId evita que el propio SKU actual genere un falso positivo de duplicado
      const skuTaken = await this.productRepo.skuExists(dto.sku, id);
      if (skuTaken) throw new ConflictError(`SKU "${dto.sku}" already in use`);
    }

    if (dto.categoryId) {
      const cat = await this.categoryRepo.findById(dto.categoryId);
      if (!cat) throw new NotFoundError('Category');
    }

    await this.productRepo.update(id, dto);
    const full = await this.productRepo.findByIdWithImages(id);
    return full!;
  }

  /**
   * Sobreescribe el stock de un producto con un valor absoluto.
   * A diferencia de updateStock del repositorio (que usa delta), este método
   * recibe el valor final directamente (útil para ajustes manuales de inventario).
   */
  async updateStock(id: string, dto: UpdateStockDto): Promise<void> {
    const existing = await this.productRepo.findById(id);
    if (!existing) throw new NotFoundError('Product');
    await this.productRepo.update(id, { stock: dto.stock });
  }

  // Elimina el producto permanentemente. Los order_items existentes mantienen productId (RESTRICT en BD).
  async delete(id: string): Promise<void> {
    const deleted = await this.productRepo.delete(id);
    if (!deleted) throw new NotFoundError('Product');
  }

  /**
   * Agrega una imagen al producto.
   * Si isPrimary es true, el repositorio desmarca automáticamente la imagen principal anterior.
   */
  async addImage(productId: string, imageData: {
    url: string;
    altText?: string;
    isPrimary?: boolean;
    sortOrder?: number;
  }) {
    const product = await this.productRepo.findById(productId);
    if (!product) throw new NotFoundError('Product');
    return this.productRepo.addImage({ productId, ...imageData });
  }
}
