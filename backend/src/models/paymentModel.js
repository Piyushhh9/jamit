import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import { env } from '../config/env.js';
import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

function getRazorpayClient() {
  if (!env.RAZORPAY_MOCK_MODE && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET) {
    return new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return null;
}

function getSigningSecret() {
  return env.RAZORPAY_KEY_SECRET || env.JWT_SECRET;
}

export const paymentModel = {
  verifyRazorpaySignature({ orderId, paymentId, signature }) {
    if (!orderId || !paymentId || !signature) return false;
    const expected = crypto
      .createHmac('sha256', getSigningSecret())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(String(signature), 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  },

  verifyWebhookSignature(rawBody, signatureHeader) {
    if (!rawBody || !signatureHeader) return false;
    const secret = env.RAZORPAY_WEBHOOK_SECRET || getSigningSecret();
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    const a = Buffer.from(expected, 'hex');
    const b = Buffer.from(String(signatureHeader), 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  },

  // Helper for tests / mock checkout to compute valid HMAC signature on backend-only test paths
  computeTestSignature(orderId, paymentId) {
    return crypto
      .createHmac('sha256', getSigningSecret())
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
  },

  async resolveAuthoritativeOrderDetails(purposeType, purposeId, userId, conn = pool) {
    const taxPercent = Number(await referenceModel.getSetting('platform_tax_percent', '18'));

    if (purposeType === 'studio_booking') {
      const [[bk]] = await conn.execute(
        `SELECT sb.*, s.name AS studioName, s.booking_rules
         FROM studio_bookings sb
         INNER JOIN studios s ON s.id = sb.studio_id
         WHERE sb.id = ? FOR UPDATE`,
        [purposeId]
      );
      if (!bk) throw new ApiError(404, 'Studio booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.user_id) !== Number(userId)) throw new ApiError(403, 'Not authorized', 'FORBIDDEN');
      if (bk.booking_status === 'confirmed' || bk.booking_status === 'completed') {
        throw new ApiError(409, 'Booking is already paid/confirmed', 'ALREADY_PAID');
      }
      if (bk.booking_status === 'cancelled') {
        throw new ApiError(400, 'Cannot pay for a cancelled booking', 'BOOKING_CANCELLED');
      }
      const subtotal = Number(bk.total_amount);
      const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
      const total = Number((subtotal + taxAmount).toFixed(2));
      const policy = bk.booking_rules || (await referenceModel.getSetting('studio_refund_policy', 'Full refund 24h before slot.'));
      return { subtotal, taxAmount, total, purposeTitle: `Studio Booking: ${bk.studioName}`, refundPolicy: policy };
    }

    if (purposeType === 'tutor_booking') {
      const [[bk]] = await conn.execute(
        `SELECT tb.*, COALESCE(tp.display_name, u.full_name) AS tutorName, tp.booking_policy
         FROM tutor_bookings tb
         INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id
         INNER JOIN users u ON u.id = tp.user_id
         WHERE tb.id = ? FOR UPDATE`,
        [purposeId]
      );
      if (!bk) throw new ApiError(404, 'Tutor booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.student_user_id) !== Number(userId)) throw new ApiError(403, 'Not authorized', 'FORBIDDEN');
      if (bk.booking_status === 'confirmed' || bk.booking_status === 'completed') {
        throw new ApiError(409, 'Lesson is already paid/confirmed', 'ALREADY_PAID');
      }
      if (bk.booking_status === 'cancelled') {
        throw new ApiError(400, 'Cannot pay for a cancelled lesson', 'BOOKING_CANCELLED');
      }
      const subtotal = Number(bk.amount);
      const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
      const total = Number((subtotal + taxAmount).toFixed(2));
      const policy = bk.booking_policy || (await referenceModel.getSetting('tutor_refund_policy', 'Full refund 12h before lesson.'));
      return { subtotal, taxAmount, total, purposeTitle: `1-on-1 Lesson with ${bk.tutorName}`, refundPolicy: policy };
    }

    if (purposeType === 'cafe_table_booking') {
      const [[bk]] = await conn.execute(
        `SELECT ctb.*, cf.name AS cafeName, cg.event_name AS eventName, cf.booking_policy
         FROM cafe_table_bookings ctb
         INNER JOIN cafe_gigs cg ON cg.id = ctb.cafe_gig_id
         INNER JOIN cafes cf ON cf.id = cg.cafe_id
         WHERE ctb.id = ? FOR UPDATE`,
        [purposeId]
      );
      if (!bk) throw new ApiError(404, 'Table booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.user_id) !== Number(userId)) throw new ApiError(403, 'Not authorized', 'FORBIDDEN');
      if (bk.booking_status === 'confirmed' || bk.booking_status === 'completed') {
        throw new ApiError(409, 'Table booking is already paid/confirmed', 'ALREADY_PAID');
      }
      if (bk.booking_status === 'cancelled') {
        throw new ApiError(400, 'Cannot pay for a cancelled reservation', 'BOOKING_CANCELLED');
      }
      const subtotal = Number(bk.total_amount);
      const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
      const total = Number((subtotal + taxAmount).toFixed(2));
      const policy = bk.booking_policy || (await referenceModel.getSetting('cafe_refund_policy', 'Full refund 6h before gig.'));
      return { subtotal, taxAmount, total, purposeTitle: `Table at ${bk.cafeName} (${bk.eventName})`, refundPolicy: policy };
    }

    if (purposeType === 'jam_contribution') {
      const [[cr]] = await conn.execute(
        `SELECT cr.*, j.title AS jamTitle
         FROM contribution_records cr
         INNER JOIN jams j ON j.id = cr.jam_id
         WHERE cr.jam_id = ? AND cr.participant_user_id = ? FOR UPDATE`,
        [purposeId, userId]
      );
      if (!cr) throw new ApiError(404, 'Jam contribution record not found', 'CONTRIBUTION_NOT_FOUND');
      if (cr.contribution_status === 'paid') {
        throw new ApiError(409, 'Jam contribution is already paid', 'ALREADY_PAID');
      }
      const subtotal = Number(cr.amount);
      const taxAmount = Number(((subtotal * taxPercent) / 100).toFixed(2));
      const total = Number((subtotal + taxAmount).toFixed(2));
      const policy = await referenceModel.getSetting('jam_refund_policy', 'Full refund if jam is cancelled.');
      return { subtotal, taxAmount, total, purposeTitle: `Jam Contribution: ${cr.jamTitle}`, refundPolicy: policy };
    }

    throw new ApiError(400, 'Unsupported payment purpose type', 'INVALID_PURPOSE');
  },

  async createOrder({ userId, purposeType, purposeId }) {
    return withTransaction(async (conn) => {
      const details = await this.resolveAuthoritativeOrderDetails(purposeType, purposeId, userId, conn);
      if (details.total <= 0) {
        throw new ApiError(400, 'This booking has zero payable amount', 'ZERO_AMOUNT');
      }

      const [[alreadyPaid]] = await conn.execute(
        `SELECT id FROM payments WHERE purpose_type = ? AND purpose_id = ? AND user_id = ? AND payment_status = 'paid' LIMIT 1`,
        [purposeType, purposeId, userId]
      );
      if (alreadyPaid) {
        throw new ApiError(409, 'Payment already completed for this item', 'ALREADY_PAID');
      }

      const amountPaise = Math.round(details.total * 100);
      const rzp = getRazorpayClient();
      let providerOrderId;
      let isMockOrder = true;

      if (rzp) {
        const order = await rzp.orders.create({
          amount: amountPaise,
          currency: 'INR',
          receipt: `jammit_${purposeType}_${purposeId}_${Date.now()}`,
          notes: { purposeType, purposeId: String(purposeId), userId: String(userId) },
        });
        providerOrderId = order.id;
        isMockOrder = false;
      } else {
        providerOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
      }

      const [res] = await conn.execute(
        `INSERT INTO payments
          (user_id, purpose_type, purpose_id, provider, provider_order_id, subtotal_amount, tax_amount, amount, currency, payment_status, refund_policy_snapshot)
         VALUES (?, ?, ?, 'razorpay', ?, ?, ?, ?, 'INR', 'created', ?)`,
        [userId, purposeType, purposeId, providerOrderId, details.subtotal, details.taxAmount, details.total, details.refundPolicy]
      );

      return {
        paymentRecordId: Number(res.insertId),
        provider: 'razorpay',
        keyId: env.RAZORPAY_KEY_ID || 'rzp_test_mock_key',
        orderId: providerOrderId,
        amountPaise,
        subtotalAmount: details.subtotal,
        taxAmount: details.taxAmount,
        amount: details.total,
        currency: 'INR',
        purposeType,
        purposeId: Number(purposeId),
        purposeTitle: details.purposeTitle,
        refundPolicy: details.refundPolicy,
        mockMode: isMockOrder,
      };
    });
  },

  async finalizeSuccessfulPayment({ providerOrderId, providerPaymentId, verifiedVia = 'signature' }, conn) {
    const [[payment]] = await conn.execute(
      `SELECT * FROM payments WHERE provider_order_id = ? FOR UPDATE`,
      [providerOrderId]
    );
    if (!payment) {
      throw new ApiError(404, 'Payment order not found', 'PAYMENT_NOT_FOUND');
    }

    if (payment.payment_status === 'paid') {
      return { alreadyProcessed: true, paymentId: Number(payment.id) };
    }

    if (providerPaymentId) {
      const [[dupPay]] = await conn.execute(
        `SELECT id FROM payments WHERE provider_payment_id = ? AND id != ? LIMIT 1`,
        [providerPaymentId, payment.id]
      );
      if (dupPay) {
        throw new ApiError(409, 'Duplicate provider payment reference', 'DUPLICATE_PAYMENT');
      }
    }

    await conn.execute(
      `UPDATE payments
       SET provider_payment_id = COALESCE(?, provider_payment_id),
           payment_status = 'paid',
           signature_verified_at = IF(? = 'signature', CURRENT_TIMESTAMP, signature_verified_at),
           paid_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [providerPaymentId || null, verifiedVia, payment.id]
    );

    if (payment.purpose_type === 'studio_booking') {
      await conn.execute(
        `UPDATE studio_bookings SET booking_status = 'confirmed', payment_id = ? WHERE id = ?`,
        [payment.id, payment.purpose_id]
      );
    } else if (payment.purpose_type === 'tutor_booking') {
      await conn.execute(
        `UPDATE tutor_bookings SET booking_status = 'confirmed', payment_id = ? WHERE id = ?`,
        [payment.id, payment.purpose_id]
      );
    } else if (payment.purpose_type === 'cafe_table_booking') {
      await conn.execute(
        `UPDATE cafe_table_bookings SET booking_status = 'confirmed', payment_id = ? WHERE id = ?`,
        [payment.id, payment.purpose_id]
      );
    } else if (payment.purpose_type === 'jam_contribution') {
      await conn.execute(
        `UPDATE contribution_records SET contribution_status = 'paid', payment_id = ? WHERE jam_id = ? AND participant_user_id = ?`,
        [payment.id, payment.purpose_id, payment.user_id]
      );
    }

    await notificationService.notify(
      {
        userId: payment.user_id,
        type: 'payment_success',
        title: 'Payment Successful! 🎸',
        message: `₹${Number(payment.amount).toLocaleString('en-IN')} paid for your ${payment.purpose_type.replace(/_/g, ' ')}.`,
        relatedEntityType: payment.purpose_type,
        relatedEntityId: payment.purpose_id,
        sendEmail: true,
      },
      conn
    );

    return {
      alreadyProcessed: false,
      paymentId: Number(payment.id),
      purposeType: payment.purpose_type,
      purposeId: Number(payment.purpose_id),
      amount: Number(payment.amount),
      paymentStatus: 'paid',
    };
  },

  async verifyAndConfirmPayment({ userId, orderId, paymentId, signature }) {
    const valid = this.verifyRazorpaySignature({ orderId, paymentId, signature });
    if (!valid) {
      throw new ApiError(400, 'Invalid Razorpay payment signature', 'INVALID_SIGNATURE');
    }

    return withTransaction(async (conn) => {
      const [[payment]] = await conn.execute(
        `SELECT id, user_id FROM payments WHERE provider_order_id = ? LIMIT 1`,
        [orderId]
      );
      if (!payment) throw new ApiError(404, 'Payment order not found', 'PAYMENT_NOT_FOUND');
      if (Number(payment.user_id) !== Number(userId)) {
        throw new ApiError(403, 'Not authorized to verify this payment', 'FORBIDDEN');
      }

      return this.finalizeSuccessfulPayment(
        { providerOrderId: orderId, providerPaymentId: paymentId, verifiedVia: 'signature' },
        conn
      );
    });
  },

  async markFailed({ userId, orderId, reason = 'Payment failed at gateway' }) {
    return withTransaction(async (conn) => {
      const [[payment]] = await conn.execute(
        `SELECT * FROM payments WHERE provider_order_id = ? FOR UPDATE`,
        [orderId]
      );
      if (!payment) throw new ApiError(404, 'Payment order not found', 'PAYMENT_NOT_FOUND');
      if (Number(payment.user_id) !== Number(userId)) throw new ApiError(403, 'Forbidden', 'FORBIDDEN');
      if (payment.payment_status === 'paid') {
        throw new ApiError(409, 'Cannot mark a paid order as failed', 'ALREADY_PAID');
      }

      await conn.execute(
        `UPDATE payments SET payment_status = 'failed', failure_reason = ? WHERE id = ?`,
        [reason, payment.id]
      );

      await notificationService.notify(
        {
          userId,
          type: 'payment_failed',
          title: 'Payment Failed',
          message: `Your payment of ₹${Number(payment.amount)} did not succeed: ${reason}`,
          relatedEntityType: payment.purpose_type,
          relatedEntityId: payment.purpose_id,
        },
        conn
      );

      return { paymentId: Number(payment.id), paymentStatus: 'failed' };
    });
  },

  async processWebhook({ eventId, eventType, payload }) {
    return withTransaction(async (conn) => {
      try {
        await conn.execute(
          `INSERT INTO payment_webhook_events (provider, event_id, event_type, payload_reference, processing_status)
           VALUES ('razorpay', ?, ?, ?, 'received')`,
          [eventId, eventType, JSON.stringify(payload)]
        );
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return { received: true, duplicate: true };
        }
        throw err;
      }

      const entity = payload?.payload?.payment?.entity;
      const refundEntity = payload?.payload?.refund?.entity;

      if (eventType === 'payment.captured' && entity?.order_id) {
        await this.finalizeSuccessfulPayment(
          { providerOrderId: entity.order_id, providerPaymentId: entity.id, verifiedVia: 'webhook' },
          conn
        );
      } else if (eventType === 'payment.failed' && entity?.order_id) {
        const [[payment]] = await conn.execute(
          `SELECT * FROM payments WHERE provider_order_id = ? FOR UPDATE`,
          [entity.order_id]
        );
        if (payment && payment.payment_status !== 'paid') {
          await conn.execute(
            `UPDATE payments SET payment_status = 'failed', failure_reason = ? WHERE id = ?`,
            [entity.error_description || 'Gateway failure', payment.id]
          );
          await notificationService.notify(
            {
              userId: payment.user_id,
              type: 'payment_failed',
              title: 'Payment Failed',
              message: `Payment order ${entity.order_id} failed.`,
              relatedEntityType: payment.purpose_type,
              relatedEntityId: payment.purpose_id,
            },
            conn
          );
        }
      } else if (eventType === 'refund.processed' && refundEntity?.payment_id) {
        const [[payment]] = await conn.execute(
          `SELECT * FROM payments WHERE provider_payment_id = ? FOR UPDATE`,
          [refundEntity.payment_id]
        );
        if (payment && payment.payment_status === 'paid') {
          await this.applyRefundRecord(payment, refundEntity.id, refundEntity.amount ? refundEntity.amount / 100 : payment.amount, 'Webhook refund processed', conn);
        }
      }

      await conn.execute(
        `UPDATE payment_webhook_events SET processing_status = 'processed', processed_at = CURRENT_TIMESTAMP
         WHERE provider = 'razorpay' AND event_id = ?`,
        [eventId]
      );

      return { received: true, duplicate: false, eventType };
    });
  },

  async applyRefundRecord(payment, providerRefundId, amount, reason, conn) {
    await conn.execute(
      `INSERT INTO refunds (payment_id, provider_refund_id, amount, refund_status, reason)
       VALUES (?, ?, ?, 'processed', ?)`,
      [payment.id, providerRefundId, amount, reason || 'Booking cancelled / refunded']
    );
    await conn.execute(`UPDATE payments SET payment_status = 'refunded' WHERE id = ?`, [payment.id]);

    if (payment.purpose_type === 'studio_booking') {
      const [[bk]] = await conn.execute(`SELECT availability_id FROM studio_bookings WHERE id = ?`, [payment.purpose_id]);
      await conn.execute(`UPDATE studio_bookings SET booking_status = 'refunded' WHERE id = ?`, [payment.purpose_id]);
      if (bk?.availability_id) {
        await conn.execute(`UPDATE studio_availability SET slot_status = 'available' WHERE id = ?`, [bk.availability_id]);
      }
    } else if (payment.purpose_type === 'tutor_booking') {
      const [[bk]] = await conn.execute(`SELECT availability_id FROM tutor_bookings WHERE id = ?`, [payment.purpose_id]);
      await conn.execute(`UPDATE tutor_bookings SET booking_status = 'refunded' WHERE id = ?`, [payment.purpose_id]);
      if (bk?.availability_id) {
        await conn.execute(`UPDATE tutor_availability SET slot_status = 'available' WHERE id = ?`, [bk.availability_id]);
      }
    } else if (payment.purpose_type === 'cafe_table_booking') {
      await conn.execute(`UPDATE cafe_table_bookings SET booking_status = 'refunded' WHERE id = ?`, [payment.purpose_id]);
    } else if (payment.purpose_type === 'jam_contribution') {
      await conn.execute(
        `UPDATE contribution_records SET contribution_status = 'refunded' WHERE payment_id = ?`,
        [payment.id]
      );
    }

    await notificationService.notify(
      {
        userId: payment.user_id,
        type: 'payment_refunded',
        title: 'Refund Processed',
        message: `₹${Number(amount).toLocaleString('en-IN')} has been refunded (${reason || 'Cancelled'}).`,
        relatedEntityType: payment.purpose_type,
        relatedEntityId: payment.purpose_id,
        sendEmail: true,
      },
      conn
    );
  },

  async refundPayment({ paymentId, userId, reason = 'Requested by user' }) {
    return withTransaction(async (conn) => {
      const [[payment]] = await conn.execute(`SELECT * FROM payments WHERE id = ? FOR UPDATE`, [paymentId]);
      if (!payment) throw new ApiError(404, 'Payment not found', 'PAYMENT_NOT_FOUND');
      if (Number(payment.user_id) !== Number(userId)) {
        throw new ApiError(403, 'Not authorized to refund this payment', 'FORBIDDEN');
      }
      if (payment.payment_status !== 'paid') {
        throw new ApiError(400, `Only paid payments can be refunded (current status: ${payment.payment_status})`, 'INVALID_STATUS');
      }

      let providerRefundId = `rfnd_mock_${crypto.randomBytes(6).toString('hex')}`;
      const rzp = getRazorpayClient();
      if (rzp && payment.provider_payment_id) {
        const rf = await rzp.payments.refund(payment.provider_payment_id, {
          amount: Math.round(Number(payment.amount) * 100),
        });
        providerRefundId = rf.id;
      }

      await this.applyRefundRecord(payment, providerRefundId, Number(payment.amount), reason, conn);
      return { paymentId: Number(payment.id), refundId: providerRefundId, paymentStatus: 'refunded' };
    });
  },

  async listMyPayments(userId) {
    const [rows] = await pool.execute(
      `SELECT id, purpose_type AS purposeType, purpose_id AS purposeId, provider, provider_order_id AS orderId,
              provider_payment_id AS paymentId, subtotal_amount AS subtotalAmount, tax_amount AS taxAmount,
              amount, currency, payment_status AS paymentStatus, refund_policy_snapshot AS refundPolicy,
              paid_at AS paidAt, created_at AS createdAt
       FROM payments WHERE user_id = ? ORDER BY created_at DESC`,
      [userId]
    );
    return rows.map((r) => ({
      ...r,
      id: Number(r.id),
      purposeId: Number(r.purposeId),
      subtotalAmount: Number(r.subtotalAmount),
      taxAmount: Number(r.taxAmount),
      amount: Number(r.amount),
    }));
  },
};
