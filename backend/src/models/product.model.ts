/**
 * Representa un producto del catálogo (vino).
 * Incluye campos específicos del dominio vitivinícola como bodega, cepa, año de cosecha
 * y graduación alcohólica, además de los campos estándar de e-commerce.
 */
export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;          // Precio unitario en la moneda local
  stock: number;          // Unidades disponibles. La BD impide que baje de 0.
  categoryId: string | null;
  sku: string | null;     // Código único de identificación del producto (Stock Keeping Unit)
  winery: string | null;  // Bodega productora
  grapeVariety: string | null; // Variedad de uva, ej: "Malbec", "Chardonnay"
  region: string | null;  // Región vitivinícola, ej: "Valle de Uco"
  country: string | null;
  vintageYear: number | null;    // Año de cosecha
  alcoholContent: number | null; // Graduación alcohólica en porcentaje
  volumeMl: number;              // Volumen de la botella en mililitros (por defecto 750ml)
  isActive: boolean;     // Si es false, el producto no aparece en el catálogo público
  createdAt: Date;
  updatedAt: Date;
}

// Imagen asociada a un producto. Un producto puede tener varias; una es la principal (isPrimary).
export interface ProductImage {
  id: string;
  productId: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;    // La imagen principal se usa en listados y vista previa
  sortOrder: number;     // Orden de visualización en la galería del producto
  createdAt: Date;
}

// Producto con su lista de imágenes cargadas
export interface ProductWithImages extends Product {
  images: ProductImage[];
}

// Vista completa del producto que incluye imágenes, nombre de categoría y datos agregados de reseñas
export interface ProductWithDetails extends ProductWithImages {
  categoryName: string | null;
  averageRating: number | null; // Promedio de calificaciones (1-5), calculado en la consulta SQL
  reviewCount: number;
}
