import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';

export const authRoutes = Router();

// Availability check
authRoutes.get('/check-availability', authController.checkAvailability);

// Email + Password Registration & Login
authRoutes.post('/register', authRateLimiter, authController.register);
authRoutes.post('/login', authRateLimiter, authController.login);

// Forgot & Reset Password (verified via email + account mobile/username match -> single-use reset token)
authRoutes.post('/forgot-password', authRateLimiter, authController.forgotPassword);
authRoutes.post('/reset-password', authRateLimiter, authController.resetPassword);

// Account Reactivation
authRoutes.post('/reactivate', authRateLimiter, authController.reactivateAccount);

// Authenticated Session & Account Security
authRoutes.get('/me', authenticate, authController.me);
authRoutes.post('/logout', authenticate, authController.logout);
authRoutes.post('/logout-all', authenticate, authController.logoutAll);
authRoutes.get('/sessions', authenticate, authController.listSessions);
authRoutes.delete('/sessions/:sessionId', authenticate, authController.revokeSession);
authRoutes.post('/deactivate', authenticate, authController.deactivateAccount);
