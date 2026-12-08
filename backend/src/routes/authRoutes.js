import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { authRateLimiter, otpRequestLimiter } from '../middleware/rateLimitMiddleware.js';

export const authRoutes = Router();

// Availability check
authRoutes.get('/check-availability', authController.checkAvailability);

// Registration (pending until OTP verified)
authRoutes.post('/register', authRateLimiter, authController.register);
authRoutes.post('/verify-registration-otp', authRateLimiter, authController.verifyRegistrationOtp);

// Password Login
authRoutes.post('/login', authRateLimiter, authController.login);

// OTP-based Passwordless Login
authRoutes.post('/request-otp', otpRequestLimiter, authController.requestOtp);
authRoutes.post('/verify-otp', authRateLimiter, authController.verifyOtp);

// Forgot & Reset Password
authRoutes.post('/forgot-password', otpRequestLimiter, authController.forgotPassword);
authRoutes.post('/reset-password', authRateLimiter, authController.resetPassword);

// OTP Resend
authRoutes.post('/resend-otp', otpRequestLimiter, authController.resendOtp);

// Account Reactivation
authRoutes.post('/reactivate', authRateLimiter, authController.reactivateAccount);

// Authenticated Session & Account Security
authRoutes.get('/me', authenticate, authController.me);
authRoutes.post('/logout', authenticate, authController.logout);
authRoutes.post('/logout-all', authenticate, authController.logoutAll);
authRoutes.get('/sessions', authenticate, authController.listSessions);
authRoutes.delete('/sessions/:sessionId', authenticate, authController.revokeSession);
authRoutes.post('/deactivate', authenticate, authController.deactivateAccount);
