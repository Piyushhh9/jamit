import { tutorModel } from '../models/tutorModel.js';
import { ApiError } from '../utils/apiError.js';

export const tutorController = {
  async list(req, res, next) {
    try {
      const result = await tutorModel.list({
        search: req.query.search,
        instrumentId: req.query.instrumentId,
        maxPrice: req.query.maxPrice,
        minExperience: req.query.minExperience,
        areaId: req.query.areaId,
        format: req.query.format,
        city: req.query.city,
        page: req.query.page,
        limit: req.query.limit,
      });
      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async getById(req, res, next) {
    try {
      const tutor = await tutorModel.getById(Number(req.params.id));
      if (!tutor) throw new ApiError(404, 'Tutor not found', 'TUTOR_NOT_FOUND');
      return res.json({ success: true, data: { tutor } });
    } catch (error) {
      next(error);
    }
  },

  async upsert(req, res, next) {
    try {
      const { bio, hourlyRate } = req.body;
      if (!bio || !hourlyRate) {
        throw new ApiError(400, 'Bio and hourly rate are required', 'VALIDATION_ERROR');
      }
      const id = await tutorModel.upsertProfile(req.user.id, req.body);
      const tutor = await tutorModel.getById(id);
      return res.status(201).json({ success: true, message: 'Tutor profile saved', data: { tutor } });
    } catch (error) {
      next(error);
    }
  },

  async updateAvailability(req, res, next) {
    try {
      const slots = Array.isArray(req.body.slots) ? req.body.slots : [];
      const availability = await tutorModel.addAvailability(Number(req.params.id), req.user.id, slots);
      return res.json({ success: true, data: { availability } });
    } catch (error) {
      next(error);
    }
  },

  async book(req, res, next) {
    try {
      const booking = await tutorModel.createBooking({
        tutorProfileId: Number(req.params.id),
        studentUserId: req.user.id,
        availabilityId: req.body.availabilityId ? Number(req.body.availabilityId) : null,
        bookingDate: req.body.bookingDate,
        startTime: req.body.startTime,
        endTime: req.body.endTime,
        teachingFormat: req.body.teachingFormat || 'in_person',
        notes: req.body.notes,
      });
      return res.status(201).json({
        success: true,
        message: booking.bookingStatus === 'confirmed'
          ? 'Lesson booked!'
          : 'Lesson slot reserved pending payment.',
        data: { booking },
      });
    } catch (error) {
      next(error);
    }
  },

  async cancelBooking(req, res, next) {
    try {
      const result = await tutorModel.cancelBooking(Number(req.params.bookingId), req.user.id);
      return res.json({ success: true, message: 'Lesson booking cancelled', data: result });
    } catch (error) {
      next(error);
    }
  },

  async rescheduleBooking(req, res, next) {
    try {
      const result = await tutorModel.rescheduleBooking(Number(req.params.bookingId), req.user.id, req.body);
      return res.json({ success: true, message: 'Lesson rescheduled', data: result });
    } catch (error) {
      next(error);
    }
  },

  async completeBooking(req, res, next) {
    try {
      const result = await tutorModel.completeBooking(Number(req.params.bookingId), req.user.id);
      return res.json({ success: true, message: 'Lesson marked completed', data: result });
    } catch (error) {
      next(error);
    }
  },

  async myBookings(req, res, next) {
    try {
      const bookings = await tutorModel.listMyBookings(req.user.id);
      return res.json({ success: true, data: { bookings } });
    } catch (error) {
      next(error);
    }
  },
};
