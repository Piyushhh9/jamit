import { Router } from 'express';
import { bandController } from '../controllers/bandController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { requireActiveCity } from '../middleware/cityMiddleware.js';

export const bandRoutes = Router();

bandRoutes.get('/', optionalAuth, bandController.list);
bandRoutes.get('/:id', optionalAuth, bandController.getById);

bandRoutes.post('/', authenticate, requireActiveCity, bandController.create);
bandRoutes.post('/:id/contact-requests', authenticate, bandController.sendContactRequest);
bandRoutes.get('/:id/contact-requests', authenticate, bandController.listContactRequests);
bandRoutes.post('/:id/contact-requests/:requestId/review', authenticate, bandController.reviewContactRequest);
