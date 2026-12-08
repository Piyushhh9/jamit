import { studioModel } from '../models/studioModel.js';
import { ApiError } from '../utils/apiError.js';

export const studioController = {
  async list(req, res, next) {
    try {
      const { search, type, areaId, city, maxPrice, minRating, sortBy, page, limit } = req.query;
      const result = await studioModel.list({
        search,
        studioType: type,
        areaId,
        city,
        maxPrice,
        minRating,
        sortBy,
        page,
        limit,
      });
      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const studio = await studioModel.getById(Number(req.params.id));
      if (!studio) throw new ApiError(404, 'Studio not found', 'STUDIO_NOT_FOUND');
      return res.json({ success: true, data: { studio } });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { name, address } = req.body;
      if (!name || name.trim().length < 2 || !address || address.trim().length < 5) {
        throw new ApiError(400, 'Studio name and full address are required', 'VALIDATION_ERROR');
      }
      const studioId = await studioModel.create(req.user.id, req.body);
      const studio = await studioModel.getById(studioId);
      return res.status(201).json({ success: true, message: 'Studio created and active in Pune', data: { studio } });
    } catch (error) {
      next(error);
    }
  },

  async updateAvailability(req, res, next) {
    try {
      const slots = Array.isArray(req.body.slots) ? req.body.slots : [];
      const availability = await studioModel.addAvailabilitySlots(Number(req.params.id), req.user.id, slots);
      return res.json({ success: true, data: { availability } });
    } catch (error) {
      next(error);
    }
  },

  async book(req, res, next) {
    try {
      const { availabilityId, bookingDate, startTime, endTime, jamId } = req.body;
      const booking = await studioModel.createBooking({
        studioId: Number(req.params.id),
        userId: req.user.id,
        availabilityId: availabilityId ? Number(availabilityId) : null,
        bookingDate,
        startTime,
        endTime,
        jamId: jamId ? Number(jamId) : null,
      });
      return res.status(201).json({
        success: true,
        message: booking.bookingStatus === 'confirmed'
          ? 'Studio slot booked and confirmed!'
          : 'Studio slot reserved pending payment.',
        data: { booking },
      });
    } catch (error) {
      next(error);
    }
  },

  async cancelBooking(req, res, next) {
    try {
      const result = await studioModel.cancelBooking(Number(req.params.bookingId), req.user.id, req.body?.reason);
      return res.json({ success: true, message: 'Studio booking cancelled', data: result });
    } catch (error) {
      next(error);
    }
  },

  async completeBooking(req, res, next) {
    try {
      const result = await studioModel.completeBooking(Number(req.params.bookingId), req.user.id);
      return res.json({ success: true, message: 'Studio booking marked completed', data: result });
    } catch (error) {
      next(error);
    }
  },

  async myBookings(req, res, next) {
    try {
      const bookings = await studioModel.listUserBookings(req.user.id);
      return res.json({ success: true, data: { bookings } });
    } catch (error) {
      next(error);
    }
  },

  async myManaged(req, res, next) {
    try {
      const studios = await studioModel.listManagedStudios(req.user.id);
      return res.json({ success: true, data: { studios } });
    } catch (error) {
      next(error);
    }
  },
};
