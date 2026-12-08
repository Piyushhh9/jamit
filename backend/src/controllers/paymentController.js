import { paymentModel } from '../models/paymentModel.js';
import { ApiError } from '../utils/apiError.js';
import { env } from '../config/env.js';

export const paymentController = {
  async createOrder(req, res, next) {
    try {
      const { purposeType, purposeId } = req.body;
      if (!purposeType || !purposeId) {
        throw new ApiError(400, 'purposeType and purposeId are required', 'VALIDATION_ERROR');
      }
      const order = await paymentModel.createOrder({
        userId: req.user.id,
        purposeType,
        purposeId: Number(purposeId),
      });
      return res.status(201).json({ success: true, data: { order } });
    } catch (error) {
      next(error);
    }
  },

  async verifyPayment(req, res, next) {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      const result = await paymentModel.verifyAndConfirmPayment({
        userId: req.user.id,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        signature: razorpay_signature,
      });
      return res.json({ success: true, message: 'Payment verified and booking confirmed', data: result });
    } catch (error) {
      next(error);
    }
  },

  async markFailed(req, res, next) {
    try {
      const { orderId, reason } = req.body;
      const result = await paymentModel.markFailed({ userId: req.user.id, orderId, reason });
      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async webhook(req, res, next) {
    try {
      const signature = req.headers['x-razorpay-signature'];
      const rawBody = req.rawBody || JSON.stringify(req.body);
      if (!paymentModel.verifyWebhookSignature(rawBody, signature)) {
        throw new ApiError(400, 'Invalid webhook signature', 'INVALID_WEBHOOK_SIGNATURE');
      }

      const payload = typeof req.body === 'object' ? req.body : JSON.parse(rawBody);
      const eventId = req.headers['x-razorpay-event-id'] || payload.id || `${payload.event}_${payload.created_at || Date.now()}`;
      const result = await paymentModel.processWebhook({
        eventId: String(eventId),
        eventType: payload.event,
        payload,
      });
      return res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  },

  async refund(req, res, next) {
    try {
      const result = await paymentModel.refundPayment({
        paymentId: Number(req.params.paymentId),
        userId: req.user.id,
        reason: req.body?.reason,
      });
      return res.json({ success: true, message: 'Refund processed', data: result });
    } catch (error) {
      next(error);
    }
  },

  async myPayments(req, res, next) {
    try {
      const payments = await paymentModel.listMyPayments(req.user.id);
      return res.json({ success: true, data: { payments } });
    } catch (error) {
      next(error);
    }
  },

  async mockComplete(req, res, next) {
    try {
      if (!env.RAZORPAY_MOCK_MODE || env.NODE_ENV === 'production') {
        throw new ApiError(403, 'Mock checkout is disabled in live mode', 'FORBIDDEN');
      }
      const { orderId, outcome = 'success' } = req.body;
      if (!orderId) throw new ApiError(400, 'orderId is required', 'VALIDATION_ERROR');
      if (outcome === 'failed') {
        const result = await paymentModel.markFailed({
          userId: req.user.id,
          orderId,
          reason: 'Simulated payment failure in Razorpay test mode',
        });
        return res.json({ success: false, message: 'Payment failed', data: result });
      }
      const mockPaymentId = `pay_mock_${Date.now()}`;
      const sig = paymentModel.computeTestSignature(orderId, mockPaymentId);
      const result = await paymentModel.verifyAndConfirmPayment({
        userId: req.user.id,
        orderId,
        paymentId: mockPaymentId,
        signature: sig,
      });
      return res.json({ success: true, message: 'Test payment verified and confirmed', data: result });
    } catch (error) {
      next(error);
    }
  },
};
