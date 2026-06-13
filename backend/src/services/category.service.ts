import { CategoryRepository } from '../repositories/category.repository';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { Category, CategoryWithChildren } from '../models/category.model';
import { NotFoundError, ConflictError } from '../utils/errors';
import { toSlug } from '../utils/slug';

/**
 * Servicio de categorías del catálogo.
 * Las categorías se devuelven siempre como un árbol jerárquico (no como lista plana),
 * lo que permite al frontend renderizar menús anidados sin lógica adicional.
 */
export class CategoryService {
  constructor(private categoryRepo = new CategoryRepository()) {}

  /**
   * Devuelve todas las categorías organizadas en árbol mediante buildTree().
   * Las categorías raíz (sin parentId) son los nodos de primer nivel;
   * las subcategorías quedan anidadas dentro de su padre en el campo children.
   */
  async getAll(): Promise<CategoryWithChildren[]> {
    const all = await this.categoryRepo.findAll();
    return this.buildTree(all);
  }

  // Devuelve una categoría por su ID o lanza NotFoundError si no existe
  async getById(id: string): Promise<Category> {
    const category = await this.categoryRepo.findById(id);
    if (!category) throw new NotFoundError('Category');
    return category;
  }

  /**
   * Crea una nueva categoría.
   * El slug se genera automáticamente a partir del nombre (ej: "Vinos Tintos" → "vinos-tintos").
   * Verifica que el slug no esté en uso antes de crear, para evitar duplicados.
   * Si se indica parentId, también verifica que la categoría padre exista.
   */
  async create(dto: CreateCategoryDto): Promise<Category> {
    const slug = toSlug(dto.name);
    const exists = await this.categoryRepo.slugExists(slug);
    if (exists) throw new ConflictError(`Category "${dto.name}" already exists`);

    if (dto.parentId) {
      const parent = await this.categoryRepo.findById(dto.parentId);
      if (!parent) throw new NotFoundError('Parent category');
    }

    return this.categoryRepo.create({
      name: dto.name,
      description: dto.description,
      parentId: dto.parentId ?? null,
    });
  }

  /**
   * Actualiza una categoría existente.
   * Si se cambia el nombre, regenera el slug y verifica que no colisione con otro.
   * El excludeId en slugExists asegura que el nombre propio actual no genere falso positivo.
   */
  async update(id: string, dto: UpdateCategoryDto): Promise<Category> {
    const existing = await this.categoryRepo.findById(id);
    if (!existing) throw new NotFoundError('Category');

    if (dto.name) {
      const slug = toSlug(dto.name);
      const taken = await this.categoryRepo.slugExists(slug, id);
      if (taken) throw new ConflictError(`Category name "${dto.name}" is already taken`);
    }

    if (dto.parentId) {
      const parent = await this.categoryRepo.findById(dto.parentId);
      if (!parent) throw new NotFoundError('Parent category');
    }

    const updated = await this.categoryRepo.update(id, {
      name: dto.name,
      description: dto.description ?? null,
      parentId: dto.parentId,
    });
    if (!updated) throw new NotFoundError('Category');
    return updated;
  }

  // Elimina una categoría. Los productos asociados quedan con categoryId = null (SET NULL en BD).
  async delete(id: string): Promise<void> {
    const deleted = await this.categoryRepo.delete(id);
    if (!deleted) throw new NotFoundError('Category');
  }

  /**
   * Convierte una lista plana de categorías en un árbol jerárquico.
   * Algoritmo: recorre la lista dos veces — primero construye el mapa de nodos,
   * luego los vincula a sus padres. Complejidad O(n).
   */
  private buildTree(categories: Category[]): CategoryWithChildren[] {
    const map = new Map<string, CategoryWithChildren>();
    const roots: CategoryWithChildren[] = [];

    // Primera pasada: carga todos los nodos en el mapa con children vacío
    for (const cat of categories) {
      map.set(cat.id, { ...cat, children: [] });
    }

    // Segunda pasada: vincula cada nodo a su padre o lo agrega como raíz
    for (const cat of map.values()) {
      if (cat.parentId && map.has(cat.parentId)) {
        map.get(cat.parentId)!.children!.push(cat);
      } else {
        roots.push(cat);
      }
    }

    return roots;
  }
}
