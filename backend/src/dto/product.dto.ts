import { z } from 'zod';

/**
 * DTO para crear un nuevo producto (vino) en el catálogo.
 * Incluye tanto campos estándar de e-commerce (precio, stock, SKU)
 * como campos específicos del dominio vitivinícola (bodega, cepa, año de cosecha).
 */
export const CreateProductDto = z.object({
  name: z.string().min(1).max(255).trim(),
  description: z.string().max(2000).trim().optional(),
  price: z.number().positive('Price must be positive'),
  stock: z.number().int().min(0).default(0),
  categoryId: z.string().uuid().optional().nullable(),
  sku: z.string().max(100).trim().optional(),        // Código único de producto; se valida unicidad en el servicio
  winery: z.string().max(255).trim().optional(),      // Bodega productora
  grapeVariety: z.string().max(255).trim().optional(), // Variedad de uva
  region: z.string().max(255).trim().optional(),
  country: z.string().max(100).trim().optional(),
  vintageYear: z.number().int().min(1800).max(new Date().getFullYear()).optional(), // Año de cosecha
  alcoholContent: z.number().min(0).max(100).optional(), // Graduación alcohólica en %
  volumeMl: z.number().int().positive().default(750),    // Volumen en ml (por defecto botella estándar)
  isActive: z.boolean().default(true),
});

// DTO para actualización parcial del producto; todos los campos son opcionales
export const UpdateProductDto = CreateProductDto.partial();

// DTO exclusivo para sobreescribir el stock directamente (usado por administradores)
export const UpdateStockDto = z.object({
  stock: z.number().int().min(0),
});

/**
 * DTO para los filtros del listado público de productos.
 * Todos los campos son opcionales. Los filtros de texto usan búsqueda parcial (ILIKE).
 * z.coerce convierte automáticamente los query params (que llegan como string) al tipo correcto.
 */
export const ProductFiltersDto = z.object({
  search: z.string().optional(),                        // Búsqueda en nombre, descripción y bodega
  categoryId: z.string().uuid().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  country: z.string().optional(),
  region: z.string().optional(),
  vintageYear: z.coerce.number().int().optional(),
  winery: z.string().optional(),
  isActive: z.coerce.boolean().optional(),              // Solo admins deberían usar isActive=false
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.enum(['price', 'name', 'createdAt', 'vintageYear']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// DTO para agregar una imagen a un producto. La URL es obligatoria; el resto es opcional.
export const AddProductImageDto = z.object({
  url: z.string().url('La URL de la imagen no es válida'),
  altText: z.string().max(255).trim().optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export type CreateProductDto = z.infer<typeof CreateProductDto>;
export type UpdateProductDto = z.infer<typeof UpdateProductDto>;
export type UpdateStockDto = z.infer<typeof UpdateStockDto>;
export type ProductFiltersDto = z.infer<typeof ProductFiltersDto>;
export type AddProductImageDto = z.infer<typeof AddProductImageDto>;
