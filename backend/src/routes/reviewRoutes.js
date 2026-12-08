import { Router } from 'express';
import { reviewController } from '../controllers/reviewController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const reviewRoutes = Router();

reviewRoutes.get('/:targetType/:targetId', reviewController.list);
reviewRoutes.post('/', authenticate, reviewController.create);
