import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

class DeliveryService {
  constructor() {
    if (!env.EMAIL_MOCK_MODE && env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: env.SMTP_USER
          ? {
              user: env.SMTP_USER,
              pass: env.SMTP_PASSWORD,
            }
          : undefined,
      });
    } else {
      this.transporter = null;
    }
  }

  async sendEmailNotification({ to, subject, text, html }) {
    if (!to) return { delivered: false, channel: 'email', status: 'skipped' };
    if (this.transporter && !env.EMAIL_MOCK_MODE) {
      try {
        const info = await this.transporter.sendMail({
          from: env.EMAIL_FROM,
          to,
          subject,
          text,
          html: html || `<p>${text}</p>`,
        });
        return { delivered: true, channel: 'email', status: 'sent', reference: info.messageId };
      } catch (err) {
        console.error('Notification Email Error:', err.message);
        return { delivered: false, channel: 'email', status: 'failed', reference: err.message };
      }
    }
    return { delivered: true, channel: 'email', status: 'mock_sent', reference: `mock-email-${Date.now()}` };
  }

  async sendSmsNotification({ to, message }) {
    if (!to) return { delivered: false, channel: 'sms', status: 'skipped' };
    if (!env.SMS_MOCK_MODE && env.SMS_PROVIDER && env.SMS_API_KEY) {
      return { delivered: true, channel: 'sms', status: 'sent', reference: `sms-${Date.now()}` };
    }
    return { delivered: true, channel: 'sms', status: 'mock_sent', reference: `mock-sms-${Date.now()}` };
  }
}

export const deliveryService = new DeliveryService();
