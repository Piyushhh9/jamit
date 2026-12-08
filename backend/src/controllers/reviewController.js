import { reviewModel } from '../models/reviewModel.js';
import { ApiError } from '../utils/apiError.js';

export const reviewController = {
  async list(req, res, next) {
    try {
      const { targetType, targetId } = req.params;
      const reviews = await reviewModel.listForTarget(targetType, Number(targetId));
      return res.json({ success: true, data: { reviews } });
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const { targetType, targetId, interactionType, interactionId, rating, reviewText } = req.body;
      if (!targetType || !targetId || !interactionType || !interactionId || !rating) {
        throw new ApiError(400, 'targetType, targetId, interactionType, interactionId, and rating are required', 'VALIDATION_ERROR');
      }
      const data = await reviewModel.createVerifiedReview({
        reviewerUserId: req.user.id,
        targetType,
        targetId: Number(targetId),
        interactionType,
        interactionId: Number(interactionId),
        rating,
        reviewText,
      });
      return res.status(201).json({ success: true, message: 'Review published', data });
    } catch (error) {
      next(error);
    }
  },
};
