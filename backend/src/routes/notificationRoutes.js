import { Router } from 'express';
import { notificationController } from '../controllers/notificationController.js';
import { authenticate } from '../middleware/authMiddleware.js';

export const notificationRoutes = Router();

notificationRoutes.get('/', authenticate, notificationController.list);
notificationRoutes.patch('/read-all', authenticate, notificationController.markAllRead);
notificationRoutes.patch('/:id/read', authenticate, notificationController.markRead);
