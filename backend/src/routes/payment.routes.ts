import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.post('/webhook', paymentController.handleWebhook);

router.use(authenticate);
router.post('/', paymentController.createPayment);
router.get('/:id', paymentController.getPaymentById);

export default router;
