import { pool } from '../config/database.js';
import { notificationModel } from '../models/notificationModel.js';
import { deliveryService } from './deliveryService.js';

export const notificationService = {
  async notify(
    {
      userId,
      type,
      title,
      message,
      relatedEntityType = null,
      relatedEntityId = null,
      sendEmail = false,
      sendSms = false,
    },
    conn = pool
  ) {
    if (!userId) return null;

    const notificationId = await notificationModel.create(
      { userId, type, title, message, relatedEntityType, relatedEntityId },
      conn
    );

    await notificationModel.logDelivery(
      { notificationId, channel: 'in_app', deliveryStatus: 'sent' },
      conn
    );

    // Optional external channel delivery (non-blocking if inside a transaction)
    if (sendEmail || sendSms) {
      Promise.resolve().then(async () => {
        try {
          const [users] = await pool.execute(
            `SELECT email, mobile FROM users WHERE id = ? LIMIT 1`,
            [userId]
          );
          const target = users[0];
          if (!target) return;

          if (sendEmail && target.email) {
            const res = await deliveryService.sendEmailNotification({
              to: target.email,
              subject: title,
              text: message,
            });
            await notificationModel.logDelivery({
              notificationId,
              channel: 'email',
              deliveryStatus: res.status,
              providerReference: res.reference || null,
            });
          }
          if (sendSms && target.mobile) {
            const res = await deliveryService.sendSmsNotification({
              to: target.mobile,
              message: `${title}: ${message}`,
            });
            await notificationModel.logDelivery({
              notificationId,
              channel: 'sms',
              deliveryStatus: res.status,
              providerReference: res.reference || null,
            });
          }
        } catch (err) {
          console.error('External notification delivery error:', err.message);
        }
      });
    }

    return notificationId;
  },
};
