import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../../.env') });
dotenv.config();

function parseDatabaseUrl() {
  const raw = process.env.DATABASE_URL || process.env.MYSQL_URL || process.env.MYSQL_PUBLIC_URL || '';
  if (!raw) return {};
  try {
    const parsed = new URL(raw);
    return {
      host: parsed.hostname || undefined,
      port: parsed.port ? Number(parsed.port) : undefined,
      user: parsed.username ? decodeURIComponent(parsed.username) : undefined,
      password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
      database: parsed.pathname ? parsed.pathname.replace(/^\//, '') : undefined,
    };
  } catch {
    return {};
  }
}

const urlDb = parseDatabaseUrl();
const railwayFrontend = process.env.RAILWAY_PUBLIC_DOMAIN
  ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
  : '';

export const env = Object.freeze({
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 5000),
  FRONTEND_URL: process.env.FRONTEND_URL || railwayFrontend || 'http://localhost:5173',
  DIST_DIR: resolve(__dirname, '../../../dist'),

  // Database (supports explicit DB_*, Railway MYSQL*, or DATABASE_URL / MYSQL_URL)
  DB_HOST: process.env.DB_HOST || process.env.MYSQLHOST || urlDb.host || '127.0.0.1',
  DB_PORT: Number(process.env.DB_PORT || process.env.MYSQLPORT || urlDb.port || 3306),
  DB_USER: process.env.DB_USER || process.env.MYSQLUSER || urlDb.user || 'root',
  DB_PASSWORD:
    (process.env.DB_HOST ? process.env.DB_PASSWORD : undefined) ??
    (process.env.MYSQLPASSWORD || urlDb.password || process.env.DB_PASSWORD || 'root'),
  DB_NAME: process.env.DB_NAME || process.env.MYSQLDATABASE || urlDb.database || 'jammit_db',

  // Session & JWT
  JWT_SECRET: process.env.JWT_SECRET || 'jammit_development_jwt_secret_must_be_changed_in_prod_12345!',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME || 'jammit_session',
  SESSION_COOKIE_MAX_AGE_DAYS: Number(process.env.SESSION_COOKIE_MAX_AGE_DAYS || 7),
  COOKIE_SECURE:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : process.env.NODE_ENV === 'production',

  // Email-Only OTP Configuration (5-minute expiry by default)
  OTP_EXPIRY_MINUTES: Number(process.env.OTP_EXPIRY_MINUTES || 5),
  OTP_RESEND_COOLDOWN_SECONDS: Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 30),
  OTP_MAX_ATTEMPTS: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  PENDING_REGISTRATION_EXPIRY_MINUTES: Number(process.env.PENDING_REGISTRATION_EXPIRY_MINUTES || 30),

  // Email Delivery (Resend HTTPS API — works on Railway Free Plan)
  RESEND_API_KEY: (process.env.RESEND_API_KEY || '').trim(),
  RESEND_FROM: (process.env.RESEND_FROM || process.env.EMAIL_FROM || 'Jammit <onboarding@resend.dev>').trim(),
  RESEND_API_URL: (process.env.RESEND_API_URL || 'https://api.resend.com/emails').trim(),

  // Notification Email / SMS fallback configuration (Notifications module only)
  EMAIL_MOCK_MODE: process.env.EMAIL_MOCK_MODE !== 'false',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_SECURE: process.env.SMTP_SECURE === 'true',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASSWORD: process.env.SMTP_PASSWORD || process.env.SMTP_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || process.env.RESEND_FROM || 'Jammit <onboarding@resend.dev>',

  // Notification SMS Configuration (Notifications module only — NOT used for OTPs)
  SMS_MOCK_MODE: process.env.SMS_MOCK_MODE !== 'false',
  SMS_PROVIDER: process.env.SMS_PROVIDER || '',
  SMS_API_KEY: process.env.SMS_API_KEY || '',
  SMS_SENDER_ID: process.env.SMS_SENDER_ID || 'JAMMIT',

  // Razorpay Payments
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  RAZORPAY_WEBHOOK_SECRET: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  RAZORPAY_MOCK_MODE: process.env.RAZORPAY_MOCK_MODE !== 'false',

  // Uploads
  UPLOAD_DIR: process.env.UPLOAD_DIR || resolve(__dirname, '../../uploads'),
  MAX_UPLOAD_SIZE_MB: Number(process.env.MAX_UPLOAD_SIZE_MB || 15),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS || 900000),
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX || 60),
});
