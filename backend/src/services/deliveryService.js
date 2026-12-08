import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

class DeliveryService {
  constructor() {
    if (!env.EMAIL_MOCK_MODE && env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE,
        auth: env.SMTP_USER ? {
          user: env.SMTP_USER,
          pass: env.SMTP_PASSWORD,
        } : undefined,
      });
    } else {
      this.transporter = null;
    }
  }

  async sendOtp({ identifier, otp, purpose, channel = 'email' }) {
    const isEmail = identifier.includes('@');
    const purposeText = {
      registration: 'Complete Your Jammit Registration',
      login: 'Jammit Sign-In Code',
      password_reset: 'Reset Your Jammit Password',
    }[purpose] || 'Jammit Verification Code';

    // Development Terminal Logging (safe dev mode only)
    if (env.DEV_OTP_CONSOLE && env.NODE_ENV !== 'production') {
      const banner = [
        '',
        '🎸 =========================================',
        `🎸 [JAMMIT OTP CODE]`,
        `🎸 To: ${identifier} (${channel})`,
        `🎸 Purpose: ${purpose.toUpperCase()}`,
        `🎸 Code: ${otp}`,
        `🎸 Expires in: ${env.OTP_EXPIRY_MINUTES} minutes`,
        '🎸 =========================================',
        '',
      ].join('\n');
      console.log(banner);
    }

    if (isEmail && this.transporter) {
      try {
        await this.transporter.sendMail({
          from: env.EMAIL_FROM,
          to: identifier,
          subject: `${purposeText} - ${otp}`,
          text: `Your Jammit verification code is: ${otp}\n\nThis code will expire in ${env.OTP_EXPIRY_MINUTES} minutes.\nIf you did not request this, please disregard this email.`,
          html: `
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #090807; color: #f6f2ec; padding: 32px; border-radius: 16px; max-width: 500px; margin: 0 auto; border: 1px solid #342419;">
              <h1 style="color: #dfa06e; margin-bottom: 8px; font-size: 24px; letter-spacing: -0.5px;">JAMMIT</h1>
              <p style="color: #b5aba0; font-size: 14px; margin-bottom: 24px;">${purposeText}</p>
              <div style="background-color: #1b1612; padding: 20px; border-radius: 12px; text-align: center; border: 1px solid rgba(223, 160, 110, 0.25); margin-bottom: 24px;">
                <span style="font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #dfa06e; font-family: monospace;">${otp}</span>
              </div>
              <p style="color: #787067; font-size: 12px; line-height: 1.5;">This code will expire in ${env.OTP_EXPIRY_MINUTES} minutes. If you did not request this code, you can safely ignore this email.</p>
            </div>
          `,
        });
      } catch (err) {
        console.error('SMTP Send Error:', err.message);
        throw new Error('Failed to deliver verification code via email provider');
      }
    }

    return {
      delivered: true,
      channel: isEmail ? 'email' : 'sms',
      mock: !this.transporter,
    };
  }
}

export const deliveryService = new DeliveryService();

