import { Router } from 'express';
import { profileController } from '../controllers/profileController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';

export const profileRoutes = Router();

profileRoutes.get('/me', authenticate, profileController.getMyProfile);
profileRoutes.put('/me', authenticate, profileController.updateMyProfile);
profileRoutes.get('/musicians', optionalAuth, profileController.listMusicians);
profileRoutes.get('/musicians/:idOrUsername', optionalAuth, profileController.getPublicMusicianProfile);
