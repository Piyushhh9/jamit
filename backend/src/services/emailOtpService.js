import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiError.js';
import { otpModel } from '../models/otpModel.js';
import { otpService } from './otpService.js';

export const OTP_PURPOSES = Object.freeze({
  EMAIL_VERIFICATION: 'EMAIL_VERIFICATION',
  PASSWORD_RESET: 'PASSWORD_RESET',
  LOGIN: 'LOGIN',
});

const PURPOSE_ALIASES = Object.freeze({
  EMAIL_VERIFICATION: OTP_PURPOSES.EMAIL_VERIFICATION,
  EMAIL_REGISTRATION: OTP_PURPOSES.EMAIL_VERIFICATION,
  REGISTRATION: OTP_PURPOSES.EMAIL_VERIFICATION,
  PASSWORD_RESET: OTP_PURPOSES.PASSWORD_RESET,
  LOGIN: OTP_PURPOSES.LOGIN,
});

const TEMPLATE_COPY = Object.freeze({
  [OTP_PURPOSES.EMAIL_VERIFICATION]: {
    subject: 'Verify your Jammit account — 6-digit verification code',
    badge: 'Account Email Verification',
    headline: 'Confirm your email address',
    intro: 'Welcome to Jammit Pune. Enter the 6-digit verification code below to verify your email and activate your musician account.',
    footerNote: 'Your permanent musician account is activated only after this email verification succeeds.',
  },
  [OTP_PURPOSES.PASSWORD_RESET]: {
    subject: 'Reset your Jammit password — 6-digit recovery code',
    badge: 'Password Recovery',
    headline: 'Reset your account password',
    intro: 'We received a request to reset the password for your Jammit musician account. Use the 6-digit code below to set a new password.',
    footerNote: 'If you did not request a password reset, you can safely ignore this email—your existing password remains unchanged.',
  },
  [OTP_PURPOSES.LOGIN]: {
    subject: 'Your Jammit sign-in verification code',
    badge: 'Sign-In Security',
    headline: 'One-time sign-in passcode',
    intro: 'Use the 6-digit one-time verification code below to sign in securely to your Jammit account.',
    footerNote: 'Never share this code with anyone. Jammit support will never ask for your verification code.',
  },
});

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST ?? env.SMTP_HOST ?? '').trim();
  const port = Number(process.env.SMTP_PORT ?? env.SMTP_PORT ?? 587);
  const secureRaw = process.env.SMTP_SECURE ?? String(env.SMTP_SECURE ?? false);
  const secure = secureRaw === 'true' || port === 465;
  const user = (process.env.SMTP_USER ?? env.SMTP_USER ?? '').trim();
  const password = (process.env.SMTP_PASSWORD ?? process.env.SMTP_PASS ?? env.SMTP_PASSWORD ?? '').trim();
  const from = (process.env.EMAIL_FROM ?? process.env.SMTP_FROM ?? env.EMAIL_FROM ?? 'Jammit <noreply@jammit.io>').trim();

  return { host, port, secure, user, password, from };
}

function buildOtpEmailHtml({ otp, purpose, recipientName = 'Musician', expiryMinutes = 5 }) {
  const copy = TEMPLATE_COPY[purpose] || TEMPLATE_COPY[OTP_PURPOSES.EMAIL_VERIFICATION];
  const safeName = escapeHtml(recipientName);
  const formattedOtp = escapeHtml(otp);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(copy.subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#090807;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#f6f2ec;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#090807;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#14110e;border:1px solid #342419;border-radius:20px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px;border-bottom:1px solid rgba(223,160,110,0.16);background:linear-gradient(135deg,#1b1612 0%,#14110e 100%);">
              <div style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#dfa06e;">JAMMIT</div>
              <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#b5aba0;margin-top:6px;">${escapeHtml(copy.badge)}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#f6f2ec;">${escapeHtml(copy.headline)}</h1>
              <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#d6cec4;">Hi ${safeName},</p>
              <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#b5aba0;">${escapeHtml(copy.intro)}</p>
              <div style="background-color:#1b1612;border:1px solid rgba(223,160,110,0.35);border-radius:14px;padding:22px 16px;text-align:center;margin-bottom:24px;">
                <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:#dfa06e;margin-bottom:8px;font-weight:700;">One-Time Passcode</div>
                <div style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#f6f2ec;">${formattedOtp}</div>
              </div>
              <p style="margin:0 0 12px;font-size:13px;line-height:1.5;color:#e8b082;">
                <strong>Valid for ${expiryMinutes} minutes.</strong> Do not share this passcode with anyone.
              </p>
              <p style="margin:0;font-size:12px;line-height:1.6;color:#787067;">${escapeHtml(copy.footerNote)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px;background-color:#0f0c0a;border-top:1px solid rgba(255,255,255,0.06);font-size:11px;color:#787067;text-align:center;">
              Jammit Musician Community &bull; Pune
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const emailOtpService = {
  OTP_PURPOSES,

  resolvePurpose(rawPurpose) {
    const key = String(rawPurpose || '').trim().toUpperCase();
    const resolved = PURPOSE_ALIASES[key];
    if (!resolved) {
      throw new ApiError(
        400,
        'Unsupported OTP purpose. Only email verification and password reset are permitted.',
        'INVALID_OTP_PURPOSE'
      );
    }
    return resolved;
  },

  assertSmtpConfigured() {
    const cfg = getSmtpConfig();
    if (!cfg.host || !cfg.user || !cfg.password) {
      throw new ApiError(
        503,
        'Email verification service is not configured. Configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD on the backend server.',
        'SMTP_NOT_CONFIGURED'
      );
    }
    return cfg;
  },

  createTransporter(cfg) {
    return nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.password,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  },

  async sendOtpEmail({ to, otp, purpose, recipientName = 'Musician', expiryMinutes = env.OTP_EXPIRY_MINUTES }) {
    const cfg = this.assertSmtpConfigured();
    const copy = TEMPLATE_COPY[purpose] || TEMPLATE_COPY[OTP_PURPOSES.EMAIL_VERIFICATION];
    const transporter = this.createTransporter(cfg);

    const text = [
      `Hi ${recipientName},`,
      '',
      copy.intro,
      '',
      `Your 6-digit Jammit verification code: ${otp}`,
      `This code expires in ${expiryMinutes} minutes.`,
      '',
      copy.footerNote,
    ].join('\n');

    const html = buildOtpEmailHtml({ otp, purpose, recipientName, expiryMinutes });

    try {
      const info = await transporter.sendMail({
        from: cfg.from,
        to,
        subject: copy.subject,
        text,
        html,
      });
      return { delivered: true, messageId: info.messageId || null };
    } catch (err) {
      console.error('[SMTP_DELIVERY_ERROR]', err.message);
      throw new ApiError(
        502,
        'Failed to deliver verification email via SMTP. Please verify your email address or SMTP server configuration.',
        'SMTP_SEND_FAILED'
      );
    }
  },

  async issueOtp({
    email,
    purpose,
    userId = null,
    pendingRegistrationId = null,
    recipientName = 'Musician',
    metadata = null,
  }) {
    const cleanEmail = otpService.normalizeEmail(email);
    const canonicalPurpose = this.resolvePurpose(purpose);

    // Ensure SMTP is configured before generating/storing a challenge
    this.assertSmtpConfigured();

    const previous = await otpModel.getLatestEmailChallenge(cleanEmail, canonicalPurpose);
    if (previous && Number(previous.seconds_since_last_sent) < env.OTP_RESEND_COOLDOWN_SECONDS) {
      const retryAfter = env.OTP_RESEND_COOLDOWN_SECONDS - Number(previous.seconds_since_last_sent);
      throw new ApiError(429, `Please wait ${retryAfter}s before requesting a new verification code`, 'OTP_COOLDOWN', {
        retryAfter,
      });
    }

    const expiryMinutes = env.OTP_EXPIRY_MINUTES || 5;
    const maxAttempts = env.OTP_MAX_ATTEMPTS || 5;
    const otp = otpService.generateCode();
    const otpHash = otpService.hash(otp, canonicalPurpose, cleanEmail);
    const resendCount = previous ? Number(previous.resend_count || 0) + 1 : 0;

    const challengeId = await otpModel.createEmailChallenge({
      email: cleanEmail,
      purpose: canonicalPurpose,
      otpHash,
      userId,
      pendingRegistrationId,
      expiresInMinutes: expiryMinutes,
      maxAttempts,
      resendCount,
      metadata,
    });

    try {
      await this.sendOtpEmail({
        to: cleanEmail,
        otp,
        purpose: canonicalPurpose,
        recipientName,
        expiryMinutes,
      });
    } catch (smtpError) {
      // Remove unsent challenge so user isn't blocked by cooldown on retry after fixing SMTP
      await otpModel.deleteEmailChallengeById(challengeId);
      throw smtpError;
    }

    return {
      challengeId,
      email: cleanEmail,
      maskedEmail: otpService.maskEmail(cleanEmail),
      purpose: canonicalPurpose,
      expiresIn: expiryMinutes * 60,
      resendIn: env.OTP_RESEND_COOLDOWN_SECONDS,
    };
  },

  async verifyOtp({ email, otp, purpose }) {
    const cleanEmail = otpService.normalizeEmail(email);
    const canonicalPurpose = this.resolvePurpose(purpose);
    const cleanOtp = String(otp || '').trim();

    if (!/^\d{6}$/.test(cleanOtp)) {
      throw new ApiError(400, 'Please enter a valid 6-digit verification code', 'VALIDATION_ERROR');
    }

    const challenge = await otpModel.getLatestEmailChallenge(cleanEmail, canonicalPurpose);
    if (!challenge || Boolean(challenge.is_expired)) {
      if (challenge) await otpModel.consumeEmailChallenge(challenge.id);
      throw new ApiError(400, 'Verification code has expired or is invalid. Please request a new code.', 'OTP_EXPIRED');
    }

    if (challenge.attempts >= challenge.max_attempts) {
      await otpModel.consumeEmailChallenge(challenge.id);
      throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.', 'OTP_ATTEMPTS_EXCEEDED');
    }

    const isValid = otpService.verifyHash(cleanOtp, canonicalPurpose, cleanEmail, challenge.otp_hash);
    if (!isValid) {
      await otpModel.incrementEmailAttempts(challenge.id);
      const remaining = Math.max(0, Number(challenge.max_attempts) - (Number(challenge.attempts) + 1));
      if (remaining === 0) {
        await otpModel.consumeEmailChallenge(challenge.id);
        throw new ApiError(429, 'Too many incorrect attempts. Please request a new code.', 'OTP_ATTEMPTS_EXCEEDED');
      }
      throw new ApiError(401, `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`, 'INVALID_OTP');
    }

    await otpModel.consumeEmailChallenge(challenge.id);
    return {
      challenge,
      email: cleanEmail,
      purpose: canonicalPurpose,
    };
  },
};
