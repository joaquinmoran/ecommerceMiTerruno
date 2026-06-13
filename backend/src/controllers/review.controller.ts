import { Request, Response, NextFunction } from 'express';
import { ReviewService } from '../services/review.service';
import { CreateReviewDto, UpdateReviewDto } from '../dto/review.dto';
import { sendSuccess, sendCreated, sendNoContent } from '../utils/api-response';

const reviewService = new ReviewService();

// Devuelve las reseñas paginadas de un producto, ordenadas por fecha descendente.
// Endpoint público: no requiere autenticación.
export async function getProductReviews(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const result = await reviewService.getProductReviews(
      req.params.productId,
      req.query.page,
      req.query.limit
    );
    sendSuccess(res, result.reviews, 200, result.meta);
  } catch (err) {
    next(err);
  }
}

// Crea una reseña del usuario autenticado sobre un producto.
// Detecta automáticamente si la compra es verificada consultando los pedidos entregados/enviados.
// Un usuario solo puede tener una reseña por producto.
export async function createReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = CreateReviewDto.parse(req.body);
    const review = await reviewService.createReview(req.user!.sub, req.params.productId, dto);
    sendCreated(res, review);
  } catch (err) {
    next(err);
  }
}

// Actualiza el rating o comentario de una reseña. Solo el autor puede editarla.
export async function updateReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dto = UpdateReviewDto.parse(req.body);
    const review = await reviewService.updateReview(req.params.id, req.user!.sub, dto);
    sendSuccess(res, review);
  } catch (err) {
    next(err);
  }
}

// Elimina una reseña. El autor puede eliminar sus propias reseñas.
// Los administradores pueden eliminar cualquier reseña (moderación de contenido).
export async function deleteReview(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isAdmin = req.user!.role === 'admin';
    await reviewService.deleteReview(req.params.id, req.user!.sub, isAdmin);
    sendNoContent(res);
  } catch (err) {
    next(err);
  }
}
