import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/role.middleware';

const router = Router();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

router.post('/', authenticate, requireAdmin, productController.createProduct);
router.put('/:id', authenticate, requireAdmin, productController.updateProduct);
router.patch('/:id/stock', authenticate, requireAdmin, productController.updateStock);
router.delete('/:id', authenticate, requireAdmin, productController.deleteProduct);
router.post('/:id/images', authenticate, requireAdmin, productController.addProductImage);

export default router;
