import { Router } from 'express';
import { studioController } from '../controllers/studioController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { requireActiveCity } from '../middleware/cityMiddleware.js';

export const studioRoutes = Router();

studioRoutes.get('/', optionalAuth, studioController.list);
studioRoutes.get('/my/bookings', authenticate, studioController.myBookings);
studioRoutes.get('/my/managed', authenticate, studioController.myManaged);
studioRoutes.get('/:id', optionalAuth, studioController.getById);

studioRoutes.post('/', authenticate, requireActiveCity, studioController.create);
studioRoutes.post('/:id/availability', authenticate, studioController.updateAvailability);
studioRoutes.post('/:id/bookings', authenticate, studioController.book);
studioRoutes.post('/bookings/:bookingId/cancel', authenticate, studioController.cancelBooking);
studioRoutes.post('/bookings/:bookingId/complete', authenticate, studioController.completeBooking);
