import { cafeModel } from '../models/cafeModel.js';
import { ApiError } from '../utils/apiError.js';

export const cafeController = {
  async listGigs(req, res, next) {
    try {
      const result = await cafeModel.listGigs({
        search: req.query.search,
        areaId: req.query.areaId,
        genreId: req.query.genreId,
        city: req.query.city,
        page: req.query.page,
        limit: req.query.limit,
      });
      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async getGigById(req, res, next) {
    try {
      const gig = await cafeModel.getGigDetails(Number(req.params.gigId));
      if (!gig) throw new ApiError(404, 'Cafe gig not found', 'GIG_NOT_FOUND');
      return res.json({ success: true, data: { gig } });
    } catch (error) {
      next(error);
    }
  },

  async createCafe(req, res, next) {
    try {
      const { name, address } = req.body;
      if (!name || !address) {
        throw new ApiError(400, 'Cafe name and address are required', 'VALIDATION_ERROR');
      }
      const cafeId = await cafeModel.createCafe(req.user.id, req.body);
      return res.status(201).json({ success: true, message: 'Cafe created', data: { cafeId } });
    } catch (error) {
      next(error);
    }
  },

  async createGig(req, res, next) {
    try {
      const { eventName, eventDate, startTime } = req.body;
      if (!eventName || !eventDate || !startTime) {
        throw new ApiError(400, 'Event name, date, and start time are required', 'VALIDATION_ERROR');
      }
      const gigId = await cafeModel.createGig(Number(req.params.cafeId), req.user.id, req.body);
      const gig = await cafeModel.getGigDetails(gigId);
      return res.status(201).json({ success: true, message: 'Live gig published', data: { gig } });
    } catch (error) {
      next(error);
    }
  },

  async bookTable(req, res, next) {
    try {
      const { tableId, guestCount } = req.body;
      if (!tableId) {
        throw new ApiError(400, 'Please select a table to reserve', 'VALIDATION_ERROR');
      }
      const booking = await cafeModel.bookTable({
        gigId: Number(req.params.gigId),
        tableId: Number(tableId),
        userId: req.user.id,
        guestCount: Number(guestCount || 2),
      });
      return res.status(201).json({
        success: true,
        message: booking.bookingStatus === 'confirmed'
          ? 'Cafe table reserved!'
          : 'Table held pending cover charge payment.',
        data: { booking },
      });
    } catch (error) {
      next(error);
    }
  },

  async cancelBooking(req, res, next) {
    try {
      const result = await cafeModel.cancelTableBooking(Number(req.params.bookingId), req.user.id);
      return res.json({ success: true, message: 'Table reservation cancelled', data: result });
    } catch (error) {
      next(error);
    }
  },

  async completeGig(req, res, next) {
    try {
      const result = await cafeModel.completeGig(Number(req.params.gigId), req.user.id);
      return res.json({ success: true, message: 'Gig marked completed', data: result });
    } catch (error) {
      next(error);
    }
  },

  async myBookings(req, res, next) {
    try {
      const bookings = await cafeModel.listMyBookings(req.user.id);
      return res.json({ success: true, data: { bookings } });
    } catch (error) {
      next(error);
    }
  },
};
