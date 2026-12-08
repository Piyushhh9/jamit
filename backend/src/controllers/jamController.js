import { jamModel } from '../models/jamModel.js';
import { ApiError } from '../utils/apiError.js';

export const jamController = {
  async list(req, res, next) {
    try {
      const result = await jamModel.list({
        search: req.query.search,
        genreId: req.query.genreId,
        instrumentId: req.query.instrumentId,
        experience: req.query.experience,
        contribution: req.query.contribution,
        areaId: req.query.areaId,
        city: req.query.city,
        onlyOpen: req.query.onlyOpen === 'true',
        sortBy: req.query.sortBy,
        lat: req.query.lat,
        lng: req.query.lng,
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
      const jam = await jamModel.getById(Number(req.params.id), req.user?.id || null);
      if (!jam) throw new ApiError(404, 'Jam session not found', 'JAM_NOT_FOUND');
      return res.json({ success: true, data: { jam } });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { title, description, genreId, scheduledDate, startTime, requiredInstruments } = req.body;
      if (!title || !description || !genreId || !scheduledDate || !startTime) {
        throw new ApiError(400, 'Title, description, genre, date, and start time are required', 'VALIDATION_ERROR');
      }
      if (!Array.isArray(requiredInstruments) || requiredInstruments.length === 0) {
        throw new ApiError(400, 'Specify at least one required instrument slot for your jam', 'VALIDATION_ERROR');
      }
      const jamId = await jamModel.create(req.user.id, req.body);
      const jam = await jamModel.getById(jamId, req.user.id);
      return res.status(201).json({ success: true, message: 'Jam session published!', data: { jam } });
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      await jamModel.updateJam(Number(req.params.id), req.user.id, req.body);
      const jam = await jamModel.getById(Number(req.params.id), req.user.id);
      return res.json({ success: true, message: 'Jam updated', data: { jam } });
    } catch (error) {
      next(error);
    }
  },

  async cancel(req, res, next) {
    try {
      const data = await jamModel.cancelJam(Number(req.params.id), req.user.id, req.body?.reason);
      return res.json({ success: true, message: 'Jam cancelled', data });
    } catch (error) {
      next(error);
    }
  },

  async complete(req, res, next) {
    try {
      const data = await jamModel.completeJam(Number(req.params.id), req.user.id);
      return res.json({ success: true, message: 'Jam marked as completed', data });
    } catch (error) {
      next(error);
    }
  },

  async apply(req, res, next) {
    try {
      const { requiredInstrumentId, message } = req.body;
      if (!requiredInstrumentId) {
        throw new ApiError(400, 'Please select an instrument slot to apply for', 'VALIDATION_ERROR');
      }
      const data = await jamModel.applyToJam({
        jamId: Number(req.params.id),
        applicantUserId: req.user.id,
        requiredInstrumentId: Number(requiredInstrumentId),
        message,
      });
      return res.status(201).json({ success: true, message: 'Application submitted to host', data });
    } catch (error) {
      next(error);
    }
  },

  async listApplications(req, res, next) {
    try {
      const applications = await jamModel.listApplicationsForJam(Number(req.params.id), req.user.id);
      return res.json({ success: true, data: { applications } });
    } catch (error) {
      next(error);
    }
  },

  async reviewApplication(req, res, next) {
    try {
      const { decision } = req.body;
      const result = await jamModel.reviewApplication({
        jamId: Number(req.params.id),
        applicationId: Number(req.params.applicationId),
        reviewerUserId: req.user.id,
        decision,
      });
      return res.json({ success: true, message: `Application ${result.status}`, data: result });
    } catch (error) {
      next(error);
    }
  },

  async myJams(req, res, next) {
    try {
      const jams = await jamModel.listMyJams(req.user.id);
      return res.json({ success: true, data: { jams } });
    } catch (error) {
      next(error);
    }
  },
};
