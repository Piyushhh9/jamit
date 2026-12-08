import { Router } from 'express';
import { jamController } from '../controllers/jamController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { requireActiveCity } from '../middleware/cityMiddleware.js';

export const jamRoutes = Router();

jamRoutes.get('/', optionalAuth, jamController.list);
jamRoutes.get('/my/list', authenticate, jamController.myJams);
jamRoutes.get('/:id', optionalAuth, jamController.getById);

jamRoutes.post('/', authenticate, requireActiveCity, jamController.create);
jamRoutes.patch('/:id', authenticate, jamController.update);
jamRoutes.post('/:id/cancel', authenticate, jamController.cancel);
jamRoutes.post('/:id/complete', authenticate, jamController.complete);

jamRoutes.post('/:id/apply', authenticate, jamController.apply);
jamRoutes.get('/:id/applications', authenticate, jamController.listApplications);
jamRoutes.post('/:id/applications/:applicationId/review', authenticate, jamController.reviewApplication);
