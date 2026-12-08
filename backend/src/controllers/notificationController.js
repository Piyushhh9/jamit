import { notificationModel } from '../models/notificationModel.js';
import { ApiError } from '../utils/apiError.js';

export const notificationController = {
  async list(req, res, next) {
    try {
      const limit = Math.min(100, Math.max(1, Number(req.query.limit || 30)));
      const offset = Math.max(0, Number(req.query.offset || 0));
      const unreadOnly = req.query.unreadOnly === 'true';
      const data = await notificationModel.listForUser(req.user.id, { limit, offset, unreadOnly });
      return res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },

  async markRead(req, res, next) {
    try {
      const ok = await notificationModel.markRead(Number(req.params.id), req.user.id);
      if (!ok) {
        throw new ApiError(404, 'Notification not found', 'NOT_FOUND');
      }
      return res.json({ success: true, message: 'Notification marked as read' });
    } catch (error) {
      next(error);
    }
  },

  async markAllRead(req, res, next) {
    try {
      const updated = await notificationModel.markAllRead(req.user.id);
      return res.json({ success: true, data: { updated } });
    } catch (error) {
      next(error);
    }
  },
};
