import { Router } from 'express';
import { paymentController } from '../controllers/paymentController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const paymentRoutes = Router();

paymentRoutes.post('/webhook', paymentController.webhook);

paymentRoutes.get('/my', authenticate, paymentController.myPayments);
paymentRoutes.post('/orders', authenticate, paymentController.createOrder);
paymentRoutes.post('/verify', authenticate, paymentController.verifyPayment);
paymentRoutes.post('/mark-failed', authenticate, paymentController.markFailed);
paymentRoutes.post('/mock-complete', authenticate, paymentController.mockComplete);
paymentRoutes.post('/:paymentId/refund', authenticate, paymentController.refund);
