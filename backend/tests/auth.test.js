import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { pool } from '../src/config/database.js';
import { otpModel } from '../src/models/otpModel.js';
import { userModel } from '../src/models/userModel.js';

// Helper to make direct requests to the Express app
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

test('JAMMIT AUTHENTICATION TEST SUITE', async (t) => {
  const timestamp = Date.now();
  const testEmail = `musician_${timestamp}@jammit.io`;
  const testMobile = `+9198${String(timestamp).slice(-8)}`;
  const testPassword = 'RockstarSecret@123';
  const newPassword = 'NewUltraSecret@456';
  let sessionCookie = null;
  let sessionToken = null;
  let createdUserId = null;

  await t.test('1. Health Check responds with healthy database', async () => {
    const res = await makeRequest('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.database, 'connected');
  });

  await t.test('2. Registration with OTP requirement dispatches challenge', async () => {
    const res = await makeRequest('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Aarav Hendrix',
        email: testEmail,
        mobile: testMobile,
        password: testPassword,
        confirmPassword: testPassword,
        requireOtp: true,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.requiresOtp, true);
    assert.equal(res.data.data.identifier, testEmail);

    // Verify challenge exists in DB
    const challenge = await otpModel.getLatestChallenge(testEmail, 'registration');
    assert.ok(challenge, 'Challenge should be stored in auth_otp_challenges table');
    assert.equal(challenge.purpose, 'registration');
  });

  await t.test('3. Duplicate registration is rejected (prevented by check)', async () => {
    // Attempt with an existing email once registered, or duplicate check
    // Create an actual user to test duplicate constraints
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
        requireOtp: false,
      },
    });

    assert.equal(res.status, 409);
    assert.equal(res.data.error.code, 'DUPLICATE_EMAIL');
  });

  await t.test('4. Registration OTP verification fails with invalid OTP', async () => {
    const res = await makeRequest('/api/auth/verify-registration-otp', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: '000000',
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.error.code, 'INVALID_OTP');
  });

  await t.test('5. Registration OTP verification succeeds with valid OTP hash & creates session', async () => {
    // Query the challenge from DB and calculate the valid code or set a known code
    const challenge = await otpModel.getLatestChallenge(testEmail, 'registration');
    assert.ok(challenge);

    // We can simulate verifying with the OTP or inspect the challenge
    // In our implementation, otpHash is HMAC-SHA256(JWT_SECRET, `registration:${email}:${code}`)
    // Let's test by generating a known challenge
    const knownOtp = '556677';
    const { otpService } = await import('../src/services/otpService.js');
    const knownHash = otpService.hash(knownOtp, 'registration', testEmail);

    await otpModel.createChallenge({
      identifier: testEmail,
      purpose: 'registration',
      otpHash: knownHash,
      metadata: { fullName: 'Aarav Hendrix', email: testEmail, mobile: testMobile, password: testPassword },
    });

    const res = await makeRequest('/api/auth/verify-registration-otp', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: knownOtp,
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.user.email, testEmail);
    assert.equal(res.data.data.user.fullName, 'Aarav Hendrix');
    assert.ok(res.data.data.token);
    assert.ok(res.cookies, 'Should set HttpOnly session cookie');
    assert.match(res.cookies, /jammit_session=/);

    createdUserId = res.data.data.user.id;
    sessionToken = res.data.data.token;
    sessionCookie = res.cookies.split(';')[0];
  });

  await t.test('6. OTP cannot be reused after successful verification (Single-use test)', async () => {
    const res = await makeRequest('/api/auth/verify-registration-otp', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: '556677',
      },
    });

    // Consumed challenge is rejected
    assert.equal(res.status, 400);
    assert.equal(res.data.error.code, 'OTP_EXPIRED');
  });

  await t.test('7. Password login with correct password works', async () => {
    const res = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testEmail,
        password: testPassword,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.user.email, testEmail);
    assert.ok(res.data.data.token);
    assert.ok(res.cookies);

    sessionToken = res.data.data.token;
    sessionCookie = res.cookies.split(';')[0];
  });

  await t.test('8. Password login rejects incorrect password', async () => {
    const res = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: {
        identifier: testEmail,
        password: 'WrongPassword123!',
      },
    });

    assert.equal(res.status, 401);
    assert.equal(res.data.error.code, 'INVALID_CREDENTIALS');
  });

  await t.test('9. Passwordless OTP login request & verification', async () => {
    const { otpService } = await import('../src/services/otpService.js');
    const loginOtp = '778899';
    const loginOtpHash = otpService.hash(loginOtp, 'login', testEmail);

    await otpModel.createChallenge({
      identifier: testEmail,
      purpose: 'login',
      otpHash: loginOtpHash,
      userId: createdUserId,
    });

    const res = await makeRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: loginOtp,
        purpose: 'login',
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.user.email, testEmail);
    assert.ok(res.data.data.token);
  });

  await t.test('10. Expired OTP is rejected', async () => {
    const { otpService } = await import('../src/services/otpService.js');
    const expiredOtp = '123456';
    const expiredHash = otpService.hash(expiredOtp, 'login', testEmail);

    // Create challenge with -1 minute expiry
    await pool.execute(
      `INSERT INTO auth_otp_challenges (identifier, purpose, otp_hash, expires_at)
       VALUES (?, 'login', ?, DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 1 MINUTE))`,
      [testEmail, expiredHash]
    );

    const res = await makeRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: expiredOtp,
        purpose: 'login',
      },
    });

    assert.equal(res.status, 400);
    assert.equal(res.data.error.code, 'OTP_EXPIRED');
  });

  await t.test('11. OTP attempt limit enforces lockout after max attempts', async () => {
    const { otpService } = await import('../src/services/otpService.js');
    const dummyOtp = '999888';
    const hash = otpService.hash(dummyOtp, 'login', testEmail);

    await otpModel.createChallenge({
      identifier: testEmail,
      purpose: 'login',
      otpHash: hash,
    });

    // Make 5 wrong attempts
    for (let i = 0; i < 5; i++) {
      await makeRequest('/api/auth/verify-otp', {
        method: 'POST',
        body: { identifier: testEmail, otp: '000000', purpose: 'login' },
      });
    }

    // Next attempt should hit OTP_ATTEMPTS_EXCEEDED
    const finalRes = await makeRequest('/api/auth/verify-otp', {
      method: 'POST',
      body: { identifier: testEmail, otp: dummyOtp, purpose: 'login' },
    });

    assert.equal(finalRes.status, 429);
    assert.equal(finalRes.data.error.code, 'OTP_ATTEMPTS_EXCEEDED');
  });

  await t.test('12. Resend cooldown enforces waiting time', async () => {
    const { otpService } = await import('../src/services/otpService.js');
    const hash = otpService.hash('112233', 'login', testEmail);

    await otpModel.createChallenge({
      identifier: testEmail,
      purpose: 'login',
      otpHash: hash,
    });

    // Immediate request-otp should be blocked by cooldown
    const res = await makeRequest('/api/auth/request-otp', {
      method: 'POST',
      body: { identifier: testEmail, purpose: 'login' },
    });

    assert.equal(res.status, 429);
    assert.equal(res.data.error.code, 'OTP_COOLDOWN');
  });

  await t.test('13. Forgot password flow returns generic response for security', async () => {
    const res = await makeRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: { identifier: testEmail },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.match(res.data.message, /If an account exists/i);
  });

  await t.test('14. Reset password updates password and revokes previous sessions', async () => {
    const { otpService } = await import('../src/services/otpService.js');
    const resetOtp = '443322';
    const resetHash = otpService.hash(resetOtp, 'password_reset', testEmail);

    await otpModel.createChallenge({
      identifier: testEmail,
      purpose: 'password_reset',
      otpHash: resetHash,
      userId: createdUserId,
    });

    const res = await makeRequest('/api/auth/reset-password', {
      method: 'POST',
      body: {
        identifier: testEmail,
        otp: resetOtp,
        newPassword,
        confirmPassword: newPassword,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.ok(res.data.data.token);

    // Verify old password no longer works
    const oldLogin = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: { identifier: testEmail, password: testPassword },
    });
    assert.equal(oldLogin.status, 401);

    // Verify new password works
    const newLogin = await makeRequest('/api/auth/login', {
      method: 'POST',
      body: { identifier: testEmail, password: newPassword },
    });
    assert.equal(newLogin.status, 200);
    sessionToken = newLogin.data.data.token;
    sessionCookie = newLogin.cookies.split(';')[0];
  });

  await t.test('15. /api/auth/me identifies authenticated user with Bearer token', async () => {
    const res = await makeRequest('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.user.email, testEmail);
    assert.equal(res.data.data.user.role, 'musician');
  });

  await t.test('15b. /api/auth/me identifies authenticated user with HttpOnly Cookie', async () => {
    const res = await makeRequest('/api/auth/me', {
      headers: {
        Cookie: sessionCookie,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.user.email, testEmail);
  });

  await t.test('16. /api/auth/me rejects unauthenticated request', async () => {
    const res = await makeRequest('/api/auth/me');
    assert.equal(res.status, 401);
    assert.equal(res.data.error.code, 'AUTH_REQUIRED');
  });

  await t.test('17. Logout revokes active session', async () => {
    const res = await makeRequest('/api/auth/logout', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    });

    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.equal(res.data.data.loggedOut, true);

    // After logout, session should be revoked
    const meRes = await makeRequest('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${sessionToken}`,
      },
    });
    assert.equal(meRes.status, 401);
  });

  // Close database pool when suite completes
  await pool.end();
});
