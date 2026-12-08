import { Router } from 'express';
import { tutorController } from '../controllers/tutorController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { requireActiveCity } from '../middleware/cityMiddleware.js';

export const tutorRoutes = Router();

tutorRoutes.get('/', optionalAuth, tutorController.list);
tutorRoutes.get('/my/bookings', authenticate, tutorController.myBookings);
tutorRoutes.get('/:id', optionalAuth, tutorController.getById);

tutorRoutes.post('/', authenticate, requireActiveCity, tutorController.upsert);
tutorRoutes.post('/:id/availability', authenticate, tutorController.updateAvailability);
tutorRoutes.post('/:id/bookings', authenticate, tutorController.book);
tutorRoutes.post('/bookings/:bookingId/cancel', authenticate, tutorController.cancelBooking);
tutorRoutes.post('/bookings/:bookingId/reschedule', authenticate, tutorController.rescheduleBooking);
tutorRoutes.post('/bookings/:bookingId/complete', authenticate, tutorController.completeBooking);
