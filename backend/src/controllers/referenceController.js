import { referenceModel } from '../models/referenceModel.js';

export const referenceController = {
  async getBootstrap(_req, res, next) {
    try {
      const [cities, areas, instruments, genres, settings] = await Promise.all([
        referenceModel.getCities(),
        referenceModel.getAreas('pune'),
        referenceModel.getInstruments(),
        referenceModel.getGenres(),
        referenceModel.getPlatformSettings(),
      ]);

      return res.json({
        success: true,
        data: { cities, areas, instruments, genres, settings },
      });
    } catch (error) {
      next(error);
    }
  },

  async getCities(_req, res, next) {
    try {
      const cities = await referenceModel.getCities();
      return res.json({ success: true, data: { cities } });
    } catch (error) {
      next(error);
    }
  },

  async getAreas(req, res, next) {
    try {
      const areas = await referenceModel.getAreas(req.query.city || null);
      return res.json({ success: true, data: { areas } });
    } catch (error) {
      next(error);
    }
  },

  async getInstruments(_req, res, next) {
    try {
      const instruments = await referenceModel.getInstruments();
      return res.json({ success: true, data: { instruments } });
    } catch (error) {
      next(error);
    }
  },

  async getGenres(_req, res, next) {
    try {
      const genres = await referenceModel.getGenres();
      return res.json({ success: true, data: { genres } });
    } catch (error) {
      next(error);
    }
  },
};
