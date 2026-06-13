/**
 * Representa una categoría del catálogo de vinos.
 * Las categorías pueden anidarse mediante parentId (ej: "Vinos" → "Tintos" → "Malbec").
 * El slug es la versión URL-friendly del nombre, usado para rutas amigables.
 */
export interface Category {
  id: string;
  name: string;
  description: string | null;
  slug: string;           // Versión URL del nombre, ej: "vinos-tintos". Generado automáticamente.
  parentId: string | null; // Si tiene valor, es una subcategoría de la categoría referenciada
  createdAt: Date;
  updatedAt: Date;
}

// Extiende Category incluyendo sus subcategorías directas, usado para armar el árbol de categorías
export interface CategoryWithChildren extends Category {
  children?: Category[];
}
