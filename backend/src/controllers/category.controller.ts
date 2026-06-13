import { Request, Response, NextFunction } from 'express';
import { CategoryService } from '../services/category.service';
import { CreateCategoryDto, UpdateCategoryDto } from '../dto/category.dto';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/api-response';

const categoryService = new CategoryService();

// Devuelve todas las categorías organizadas en árbol jerárquico (nodos raíz con hijos anidados).
export async function getCategories(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const categories = await categoryService.getAll();
    sendSuccess(res, categories);
  } catch (err) {
    next(err);
  }
}

// Devuelve una categoría por su ID. Lanza 404 si no existe.
export async function getCategoryById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const category = await categoryService.getById(req.params.id);
    sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
}

// Crea una nueva categoría. El slug se genera automáticamente desde el nombre.
// Verifica unicidad del slug y existencia del parentId si se proveyó. Solo para administradores.
export async function createCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateCategoryDto.parse(req.body);
    const category = await categoryService.create(dto);
    sendCreated(res, category);
  } catch (err) {
    next(err);
  }
}

// Actualiza nombre, descripción o categoría padre. Regenera el slug si cambia el nombre.
// Solo para administradores.
export async function updateCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateCategoryDto.parse(req.body);
    const category = await categoryService.update(req.params.id, dto);
    sendSuccess(res, category);
  } catch (err) {
    next(err);
  }
}

// Elimina una categoría. Los productos asociados quedan con categoryId = null (SET NULL en BD).
// Solo para administradores.
export async function deleteCategory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await categoryService.delete(req.params.id);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
