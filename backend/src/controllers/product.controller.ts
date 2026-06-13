import { Request, Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service';
import { CreateProductDto, UpdateProductDto, UpdateStockDto, ProductFiltersDto, AddProductImageDto } from '../dto/product.dto';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/api-response';

const productService = new ProductService();

// Devuelve el catálogo paginado aplicando los filtros opcionales del query string
// (categoría, precio, año, bodega, región, etc.). Incluye metadata de paginación.
export async function getProducts(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const filters = ProductFiltersDto.parse(req.query);
    const result = await productService.getAll(filters);
    sendSuccess(res, result.products, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

// Devuelve un producto con sus imágenes, categoría y métricas de reseñas (rating promedio y total).
export async function getProductById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const product = await productService.getById(req.params.id);
    sendSuccess(res, product);
  } catch (err) {
    next(err);
  }
}

// Crea un nuevo vino en el catálogo. Verifica unicidad del SKU y existencia de la categoría.
// Solo para administradores.
export async function createProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateProductDto.parse(req.body);
    const product = await productService.create(dto);
    sendCreated(res, product);
  } catch (err) {
    next(err);
  }
}

// Actualiza los datos de un producto existente (actualización parcial).
// Verifica colisión de SKU y existencia de categoría si se modifican esos campos.
// Solo para administradores.
export async function updateProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateProductDto.parse(req.body);
    const product = await productService.update(req.params.id, dto);
    sendSuccess(res, product);
  } catch (err) {
    next(err);
  }
}

// Actualiza el stock de un producto con un valor absoluto (no delta).
// Útil para ajustes manuales de inventario. Solo para administradores.
export async function updateStock(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateStockDto.parse(req.body);
    await productService.updateStock(req.params.id, dto);
    sendSuccess(res, { message: 'Stock updated successfully' });
  } catch (err) {
    next(err);
  }
}

// Elimina un producto del catálogo permanentemente. Solo para administradores.
// Los order_items existentes retienen la referencia (RESTRICT en BD).
export async function deleteProduct(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await productService.delete(req.params.id);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}

// Agrega una imagen al producto. Si isPrimary es true, desmarca la imagen principal anterior.
// Solo para administradores.
export async function addProductImage(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = AddProductImageDto.parse(req.body);
    const image = await productService.addImage(req.params.id, dto);
    sendCreated(res, image);
  } catch (err) {
    next(err);
  }
}
