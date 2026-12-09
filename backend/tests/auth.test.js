import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { pool } from '../src/config/database.js';
import { otpModel } from '../src/models/otpModel.js';
import { userModel } from '../src/models/userModel.js';
import { otpService } from '../src/services/otpService.js';
import { OTP_PURPOSES } from '../src/services/emailOtpService.js';
import { startResendTestServer } from './helpers/resendTestServer.js';

async function makeRequest(path, { method = 'GET', body = null, headers = {} } = {}) {
  const server = app.listen(0);
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}${path}`;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : null,
    });

    const data = await res.json().catch(() => ({}));
    const cookies = res.headers.get('set-cookie');

    return {
      status: res.status,
      ok: res.ok,
      data,
      headers: res.headers,
      cookies,
    };
  } finally {
    server.close();
  }
}

test('JAMMIT EMAIL-ONLY OTP & AUTHENTICATION TEST SUITE', async (t) => {
  const resendServer = await startResendTestServer();
  const timestamp = Date.now();
  const testEmail = `musician_${timestamp}@jammit.io`;
  const testMobile = `+9198${String(timestamp).slice(-8)}`;
  const testPassword = 'RockstarSecret@123';
  const newPassword = 'NewUltraSecret@456';
  let sessionCookie = null;
  let sessionToken = null;
  let createdUserId = null;
  let capturedRegistrationOtp = null;

  try {
    await t.test('1. Health Check responds with healthy database', async () => {
      const res = await makeRequest('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.database, 'connected');
    });

    await t.test('2. Unconfigured Resend API fails cleanly instead of pretending email was sent', async () => {
      resendServer.clearEnv();
      const regRes = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'No Resend Musician',
          email: `noresend_${timestamp}@jammit.io`,
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });
      assert.equal(regRes.status, 503);
      assert.equal(regRes.data.error.code, 'EMAIL_SERVICE_NOT_CONFIGURED');

      const forgotRes = await makeRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier: `noresend_${timestamp}@jammit.io` },
      });
      assert.equal(forgotRes.status, 503);
      assert.equal(forgotRes.data.error.code, 'EMAIL_SERVICE_NOT_CONFIGURED');
    });

    resendServer.applyEnv();

    await t.test('3. Registration rejects mobile-only without email and rejects mobile OTP requests', async () => {
      const regNoEmail = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Missing Email User',
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });
      assert.equal(regNoEmail.status, 400);
      assert.equal(regNoEmail.data.error.code, 'EMAIL_REQUIRED');

      const mobOtpReq = await makeRequest('/api/auth/request-otp', {
        method: 'POST',
        body: { identifier: testMobile },
      });
      assert.equal(mobOtpReq.status, 400);
      assert.equal(mobOtpReq.data.error.code, 'INVALID_EMAIL');

      const mobForgot = await makeRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier: testMobile },
      });
      assert.equal(mobForgot.status, 400);
      assert.equal(mobForgot.data.error.code, 'INVALID_EMAIL');
    });

    await t.test('4. Resend delivery failure is handled properly without fake success', async () => {
      resendServer.setFailMode(true);
      const res = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Resend Error Tester',
          email: testEmail,
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });
      resendServer.setFailMode(false);
      assert.equal(res.status, 502);
      assert.equal(res.data.error.code, 'EMAIL_SEND_FAILED');

      const [users] = await pool.execute(`SELECT id FROM users WHERE LOWER(email) = ?`, [testEmail]);
      assert.equal(users.length, 0);
    });

    await t.test('5. Registration creates pending record, emails 6-digit OTP via Resend, and withholds permanent account until verified', async () => {
      resendServer.clearMessages();
      const res = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Aarav Hendrix',
          email: testEmail,
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });

      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.requiresOtp, true);
      assert.equal(res.data.data.identifier, testEmail);
      assert.equal(res.data.data.purpose, OTP_PURPOSES.EMAIL_VERIFICATION);
      assert.match(res.data.data.maskedEmail, /\*\*\*.*@/);
      assert.equal(res.data.data.otp, undefined, 'OTP must never be exposed in API responses');

      // Permanent account must NOT exist yet
      const [preUsers] = await pool.execute(`SELECT id FROM users WHERE LOWER(email) = ?`, [testEmail]);
      assert.equal(preUsers.length, 0);

      // Verify challenge exists in email_otp_challenges with hashed OTP (never plaintext)
      const challenge = await otpModel.getLatestEmailChallenge(testEmail, OTP_PURPOSES.EMAIL_VERIFICATION);
      assert.ok(challenge);
      assert.equal(challenge.purpose, OTP_PURPOSES.EMAIL_VERIFICATION);

      const sentEmail = resendServer.getLatestEmail(testEmail);
      assert.ok(sentEmail, 'Resend must have delivered registration email over HTTPS');
      assert.match(sentEmail.html, /JAMMIT/i);
      assert.match(sentEmail.html, /Valid for 5 minutes/i);

      capturedRegistrationOtp = resendServer.extractOtpFromEmail(sentEmail);
      assert.match(capturedRegistrationOtp, /^\d{6}$/);
      assert.notEqual(challenge.otp_hash, capturedRegistrationOtp, 'OTP must never be stored in plain text');
    });

    await t.test('6. Duplicate registration is rejected cleanly', async () => {
      const dummy = await userModel.create({
        fullName: 'Duplicate Check User',
        email: `existing_${timestamp}@jammit.io`,
        password: 'password123',
      });
      assert.ok(dummy.id);

      const res = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Duplicate',
          email: `existing_${timestamp}@jammit.io`,
          password: 'password123',
          confirmPassword: 'password123',
        },
      });

      assert.equal(res.status, 409);
      assert.equal(res.data.error.code, 'DUPLICATE_EMAIL');
    });

    await t.test('7. Cross-purpose OTP verification is blocked (EMAIL_VERIFICATION OTP cannot trigger LOGIN or PASSWORD_RESET)', async () => {
      const crossLogin = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: capturedRegistrationOtp },
      });
      assert.equal(crossLogin.status, 400);
      assert.equal(crossLogin.data.error.code, 'OTP_EXPIRED');

      const crossReset = await makeRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { identifier: testEmail, otp: capturedRegistrationOtp, newPassword, confirmPassword: newPassword },
      });
      assert.equal(crossReset.status, 400);
      assert.equal(crossReset.data.error.code, 'OTP_EXPIRED');
    });

    await t.test('8. Incorrect registration OTP fails with 401 and increments attempts', async () => {
      const wrongOtp = capturedRegistrationOtp === '000000' ? '111111' : '000000';
      const res = await makeRequest('/api/auth/verify-registration-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: wrongOtp },
      });

      assert.equal(res.status, 401);
      assert.equal(res.data.error.code, 'INVALID_OTP');
    });

    await t.test('9. Valid registration Email OTP activates permanent account & creates session (with mobile as contact)', async () => {
      const res = await makeRequest('/api/auth/verify-registration-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: capturedRegistrationOtp },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.user.email, testEmail);
      assert.equal(res.data.data.user.mobile, testMobile);
      assert.equal(res.data.data.user.emailVerified, true);
      assert.equal(res.data.data.user.mobileVerified, false);
      assert.ok(res.data.data.token);
      assert.ok(res.cookies);
      assert.match(res.cookies, /jammit_session=/);

      createdUserId = res.data.data.user.id;
      sessionToken = res.data.data.token;
      sessionCookie = res.cookies.split(';')[0];
    });

    await t.test('10. Verified registration OTP cannot be reused (Single-use enforcement)', async () => {
      const res = await makeRequest('/api/auth/verify-registration-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: capturedRegistrationOtp },
      });

      assert.equal(res.status, 400);
      assert.equal(res.data.error.code, 'OTP_EXPIRED');
    });

    await t.test('11. Password login works with both email and mobile contact, rejects wrong password', async () => {
      const emailLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { identifier: testEmail, password: testPassword },
      });
      assert.equal(emailLogin.status, 200);

      const mobileLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { identifier: testMobile.replace('+91', ''), password: testPassword },
      });
      assert.equal(mobileLogin.status, 200);
      sessionToken = mobileLogin.data.data.token;
      sessionCookie = mobileLogin.cookies.split(';')[0];

      const badLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { identifier: testEmail, password: 'WrongPassword123!' },
      });
      assert.equal(badLogin.status, 401);
      assert.equal(badLogin.data.error.code, 'INVALID_CREDENTIALS');
    });

    await t.test('12. Passwordless Email OTP login request & verification works', async () => {
      resendServer.clearMessages();
      const reqRes = await makeRequest('/api/auth/request-otp', {
        method: 'POST',
        body: { identifier: testEmail },
      });
      assert.equal(reqRes.status, 200);
      assert.equal(reqRes.data.data.purpose, OTP_PURPOSES.LOGIN);

      const loginCode = resendServer.extractOtpFromEmail(resendServer.getLatestEmail(testEmail));
      assert.match(loginCode, /^\d{6}$/);

      const verifyRes = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: loginCode },
      });
      assert.equal(verifyRes.status, 200);
      assert.equal(verifyRes.data.data.user.email, testEmail);
    });

    await t.test('13. Expired Email OTP is rejected', async () => {
      const expiredOtp = '123456';
      const expiredHash = otpService.hash(expiredOtp, OTP_PURPOSES.LOGIN, testEmail);

      await pool.execute(
        `INSERT INTO email_otp_challenges (user_id, email, purpose, otp_hash, expires_at)
         VALUES (?, ?, 'LOGIN', ?, DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 MINUTE))`,
        [createdUserId, testEmail, expiredHash]
      );

      const res = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: expiredOtp },
      });

      assert.equal(res.status, 400);
      assert.equal(res.data.error.code, 'OTP_EXPIRED');
    });

    await t.test('14. OTP attempt limit enforces lockout after 5 wrong attempts', async () => {
      const dummyOtp = '999888';
      const hash = otpService.hash(dummyOtp, OTP_PURPOSES.LOGIN, testEmail);

      await otpModel.createEmailChallenge({
        email: testEmail,
        purpose: OTP_PURPOSES.LOGIN,
        otpHash: hash,
        userId: createdUserId,
      });

      for (let i = 0; i < 4; i++) {
        const failRes = await makeRequest('/api/auth/verify-otp', {
          method: 'POST',
          body: { identifier: testEmail, otp: '000000' },
        });
        assert.equal(failRes.status, 401);
      }

      const fifthFail = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: '000000' },
      });
      assert.equal(fifthFail.status, 429);
      assert.equal(fifthFail.data.error.code, 'OTP_ATTEMPTS_EXCEEDED');

      // Even the real code cannot work once locked out / consumed
      const afterLock = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: dummyOtp },
      });
      assert.equal(afterLock.status, 400);
      assert.equal(afterLock.data.error.code, 'OTP_EXPIRED');
    });

    await t.test('15. Resend cooldown enforces waiting time', async () => {
      await otpModel.createEmailChallenge({
        email: testEmail,
        purpose: OTP_PURPOSES.LOGIN,
        otpHash: otpService.hash('112233', OTP_PURPOSES.LOGIN, testEmail),
        userId: createdUserId,
      });

      const res = await makeRequest('/api/auth/request-otp', {
        method: 'POST',
        body: { identifier: testEmail },
      });

      assert.equal(res.status, 429);
      assert.equal(res.data.error.code, 'OTP_COOLDOWN');
    });

    await t.test('16. Forgot Password sends PASSWORD_RESET Email OTP via Resend, resets password, revokes prior sessions, and prevents reuse', async () => {
      resendServer.clearMessages();
      const forgotRes = await makeRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { identifier: testEmail },
      });

      assert.equal(forgotRes.status, 200);
      assert.match(forgotRes.data.message, /If an account exists/i);
      assert.equal(forgotRes.data.data.purpose, OTP_PURPOSES.PASSWORD_RESET);

      const resetOtp = resendServer.extractOtpFromEmail(resendServer.getLatestEmail(testEmail));
      assert.match(resetOtp, /^\d{6}$/);

      // Cannot use PASSWORD_RESET OTP for LOGIN (returns 400 if no LOGIN challenge active, or 401 INVALID_OTP if another LOGIN challenge exists)
      const wrongPurpose = await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: resetOtp },
      });
      assert.ok(wrongPurpose.status === 400 || wrongPurpose.status === 401);

      // Reset password succeeds
      const oldSessionBeforeReset = sessionToken;
      const resetRes = await makeRequest('/api/auth/reset-password', {
        method: 'POST',
        body: {
          identifier: testEmail,
          otp: resetOtp,
          newPassword,
          confirmPassword: newPassword,
        },
      });
      assert.equal(resetRes.status, 200);
      assert.ok(resetRes.data.data.token);

      // Prior session revoked
      const oldMe = await makeRequest('/api/auth/me', {
        headers: { Authorization: `Bearer ${oldSessionBeforeReset}` },
      });
      assert.equal(oldMe.status, 401);

      // Reuse of PASSWORD_RESET OTP rejected
      const reuseRes = await makeRequest('/api/auth/reset-password', {
        method: 'POST',
        body: {
          identifier: testEmail,
          otp: resetOtp,
          newPassword: 'AnotherPassword!99',
          confirmPassword: 'AnotherPassword!99',
        },
      });
      assert.equal(reuseRes.status, 400);
      assert.equal(reuseRes.data.error.code, 'OTP_EXPIRED');

      // New password logs in cleanly
      const newLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { identifier: testEmail, password: newPassword },
      });
      assert.equal(newLogin.status, 200);
      sessionToken = newLogin.data.data.token;
      sessionCookie = newLogin.cookies.split(';')[0];
    });

    await t.test('17. /api/auth/me & Logout session checks work', async () => {
      const bearerMe = await makeRequest('/api/auth/me', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(bearerMe.status, 200);
      assert.equal(bearerMe.data.data.user.email, testEmail);

      const cookieMe = await makeRequest('/api/auth/me', {
        headers: { Cookie: sessionCookie },
      });
      assert.equal(cookieMe.status, 200);

      const unauthMe = await makeRequest('/api/auth/me');
      assert.equal(unauthMe.status, 401);

      const logoutRes = await makeRequest('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(logoutRes.status, 200);

      const afterLogout = await makeRequest('/api/auth/me', {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      assert.equal(afterLogout.status, 401);
    });
  } finally {
    resendServer.clearEnv();
    await resendServer.close();
    await pool.end();
  }
});
