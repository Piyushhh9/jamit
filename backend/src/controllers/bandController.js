import { bandModel } from '../models/bandModel.js';
import { ApiError } from '../utils/apiError.js';

export const bandController = {
  async list(req, res, next) {
    try {
      const result = await bandModel.list({
        search: req.query.search,
        genreId: req.query.genreId,
        areaId: req.query.areaId,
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
      const band = await bandModel.getById(Number(req.params.id), req.user?.id || null);
      if (!band) throw new ApiError(404, 'Band not found', 'BAND_NOT_FOUND');
      return res.json({ success: true, data: { band } });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { bandName, description, genreId } = req.body;
      if (!bandName || !description || !genreId) {
        throw new ApiError(400, 'Band name, description, and genre are required', 'VALIDATION_ERROR');
      }
      const id = await bandModel.create(req.user.id, req.body);
      const band = await bandModel.getById(id, req.user.id);
      return res.status(201).json({ success: true, message: 'Band profile created', data: { band } });
    } catch (error) {
      next(error);
    }
  },

  async sendContactRequest(req, res, next) {
    try {
      const { message, eventType, eventDate } = req.body;
      if (!message || message.trim().length < 5) {
        throw new ApiError(400, 'Please include a short message explaining your event or inquiry', 'VALIDATION_ERROR');
      }
      const data = await bandModel.sendContactRequest({
        bandId: Number(req.params.id),
        requesterUserId: req.user.id,
        eventType,
        eventDate,
        message,
      });
      return res.status(201).json({ success: true, message: 'Contact request sent to band', data });
    } catch (error) {
      next(error);
    }
  },

  async listContactRequests(req, res, next) {
    try {
      const requests = await bandModel.listContactRequests(Number(req.params.id), req.user.id);
      return res.json({ success: true, data: { requests } });
    } catch (error) {
      next(error);
    }
  },

  async reviewContactRequest(req, res, next) {
    try {
      const data = await bandModel.reviewContactRequest({
        bandId: Number(req.params.id),
        requestId: Number(req.params.requestId),
        reviewerUserId: req.user.id,
        decision: req.body.decision,
      });
      return res.json({ success: true, message: `Contact request ${data.requestStatus}`, data });
    } catch (error) {
      next(error);
    }
  },
};
