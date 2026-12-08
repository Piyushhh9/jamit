import { Router } from 'express';
import { cafeController } from '../controllers/cafeController.js';
import { authenticate, optionalAuth } from '../middleware/authMiddleware.js';
import { requireActiveCity } from '../middleware/cityMiddleware.js';

export const cafeRoutes = Router();

cafeRoutes.get('/gigs', optionalAuth, cafeController.listGigs);
cafeRoutes.get('/gigs/:gigId', optionalAuth, cafeController.getGigById);
cafeRoutes.get('/my/bookings', authenticate, cafeController.myBookings);

cafeRoutes.post('/', authenticate, requireActiveCity, cafeController.createCafe);
cafeRoutes.post('/:cafeId/gigs', authenticate, cafeController.createGig);
cafeRoutes.post('/gigs/:gigId/bookings', authenticate, cafeController.bookTable);
cafeRoutes.post('/gigs/:gigId/complete', authenticate, cafeController.completeGig);
cafeRoutes.post('/bookings/:bookingId/cancel', authenticate, cafeController.cancelBooking);
