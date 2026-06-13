import { Router } from 'express';
import * as discountController from '../controllers/discount.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireAdmin } from '../middlewares/role.middleware';

const router = Router();

router.post('/validate', authenticate, discountController.validateDiscount);

router.use(authenticate, requireAdmin);
router.get('/', discountController.getDiscounts);
router.post('/', discountController.createDiscount);
router.get('/:id', discountController.getDiscountById);
router.put('/:id', discountController.updateDiscount);
router.delete('/:id', discountController.deleteDiscount);

export default router;
