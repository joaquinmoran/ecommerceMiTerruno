import { ReviewRepository } from '../repositories/review.repository';
import { CreateReviewDto, UpdateReviewDto } from '../dto/review.dto';
import { Review } from '../models/review.model';
import { NotFoundError, ConflictError, ForbiddenError } from '../utils/errors';
import { buildMeta, parsePagination } from '../utils/pagination';

/**
 * Servicio de reseñas de productos.
 * La restricción UNIQUE (user_id, product_id) en BD garantiza una reseña por usuario/producto,
 * pero se verifica previamente en el servicio para devolver un error más descriptivo.
 */
export class ReviewService {
  constructor(private reviewRepo = new ReviewRepository()) {}

  // Devuelve las reseñas paginadas de un producto, ordenadas por fecha descendente
  async getProductReviews(productId: string, page: unknown, limit: unknown) {
    const pagination = parsePagination(page, limit);
    const { reviews, total } = await this.reviewRepo.findByProductId(
      productId,
      pagination.limit,
      pagination.offset
    );
    return { reviews, meta: buildMeta(pagination.page, pagination.limit, total) };
  }

  /**
   * Crea una reseña del usuario sobre un producto.
   * Verifica que no exista una reseña previa del mismo usuario para ese producto.
   * Detecta automáticamente si la compra está verificada consultando los pedidos del usuario.
   */
  async createReview(userId: string, productId: string, dto: CreateReviewDto): Promise<Review> {
    const existing = await this.reviewRepo.findByUserAndProduct(userId, productId);
    if (existing) throw new ConflictError('You have already reviewed this product');

    // Marca la reseña como "compra verificada" si el usuario tiene un pedido entregado/enviado del producto
    const isVerified = await this.reviewRepo.userHasPurchasedProduct(userId, productId);

    return this.reviewRepo.create({
      userId,
      productId,
      rating: dto.rating,
      comment: dto.comment,
      isVerifiedPurchase: isVerified,
    });
  }

  /**
   * Actualiza el rating o comentario de una reseña.
   * Solo el autor de la reseña puede editarla.
   */
  async updateReview(id: string, userId: string, dto: UpdateReviewDto): Promise<Review> {
    const review = await this.reviewRepo.findById(id);
    if (!review) throw new NotFoundError('Review');
    if (review.userId !== userId) throw new ForbiddenError('You can only edit your own reviews');

    const updated = await this.reviewRepo.update(id, {
      rating: dto.rating,
      comment: dto.comment ?? null,
    });
    return updated!;
  }

  /**
   * Elimina una reseña.
   * El autor puede eliminar sus propias reseñas.
   * Los administradores pueden eliminar cualquier reseña (para moderación de contenido).
   */
  async deleteReview(id: string, userId: string, isAdmin: boolean): Promise<void> {
    const review = await this.reviewRepo.findById(id);
    if (!review) throw new NotFoundError('Review');
    if (!isAdmin && review.userId !== userId) {
      throw new ForbiddenError('You can only delete your own reviews');
    }
    await this.reviewRepo.delete(id);
  }
}
