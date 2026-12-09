import test from 'node:test';
import assert from 'node:assert/strict';
import { app } from '../src/app.js';
import { pool } from '../src/config/database.js';
import { userModel } from '../src/models/userModel.js';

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

test('JAMMIT EMAIL & PASSWORD AUTHENTICATION TEST SUITE', async (t) => {
  const timestamp = Date.now();
  const testEmail = `musician_${timestamp}@jammit.io`;
  const testUsername = `aarav_${String(timestamp).slice(-8)}`;
  const testMobile = `+9198${String(timestamp).slice(-8)}`;
  const testPassword = 'RockstarSecret@123';
  const newPassword = 'NewUltraSecret@456';
  let sessionCookie = null;
  let sessionToken = null;
  let resetToken = null;

  try {
    await t.test('1. Health Check responds with healthy database', async () => {
      const res = await makeRequest('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.data.success, true);
      assert.equal(res.data.database, 'connected');
    });

    await t.test('2. OTP endpoints are disabled / removed', async () => {
      for (const path of ['/api/auth/request-otp', '/api/auth/verify-otp', '/api/auth/verify-registration-otp', '/api/auth/resend-otp']) {
        const res = await makeRequest(path, { method: 'POST', body: { email: testEmail, otp: '123456' } });
        assert.equal(res.status, 404);
      }
    });

    await t.test('3. Registration requires valid email & password and enforces Pune city', async () => {
      const noEmail = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Missing Email',
          username: `me_${String(timestamp).slice(-8)}`,
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });
      assert.equal(noEmail.status, 400);
      assert.equal(noEmail.data.error.code, 'EMAIL_REQUIRED');

      const shortPw = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Short Password',
          username: `sp_${String(timestamp).slice(-8)}`,
          email: `short_${timestamp}@jammit.io`,
          mobile: testMobile,
          password: '123',
          confirmPassword: '123',
        },
      });
      assert.equal(shortPw.status, 400);

      const badCity = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Mumbai User',
          username: `mu_${String(timestamp).slice(-8)}`,
          email: `mu_${timestamp}@jammit.io`,
          mobile: testMobile,
          citySlug: 'mumbai',
          password: testPassword,
          confirmPassword: testPassword,
        },
      });
      assert.equal(badCity.status, 403);
      assert.equal(badCity.data.error.code, 'CITY_NOT_OPERATIONAL');
    });

    await t.test('4. Registration creates account immediately with email + password and sets HttpOnly cookie & Bearer token', async () => {
      const res = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Aarav Hendrix',
          username: testUsername,
          email: testEmail,
          mobile: testMobile,
          password: testPassword,
          confirmPassword: testPassword,
        },
      });

      assert.equal(res.status, 201);
      assert.equal(res.data.success, true);
      assert.equal(res.data.data.user.email, testEmail);
      assert.equal(res.data.data.user.username, testUsername);
      assert.equal(res.data.data.user.mobile, testMobile);
      assert.equal(res.data.data.nextStep, 'complete_profile');
      assert.ok(res.data.data.token);
      assert.ok(res.cookies);
      assert.match(res.cookies, /jammit_session=/);

      sessionToken = res.data.data.token;
      sessionCookie = res.cookies.split(';')[0];

      // Registration with autoLogin: false creates user without auto-signing in (for login redirect flow)
      const emailOnlyRes = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Email Only User',
          username: `eo_${String(timestamp).slice(-8)}`,
          email: `emailonly_${timestamp}@jammit.io`,
          password: testPassword,
          confirmPassword: testPassword,
          autoLogin: false,
        },
      });
      assert.equal(emailOnlyRes.status, 201);
      assert.equal(emailOnlyRes.data.data.user.email, `emailonly_${timestamp}@jammit.io`);
      assert.equal(emailOnlyRes.data.data.nextStep, 'login');
      assert.equal(emailOnlyRes.data.data.token, undefined);
      assert.equal(emailOnlyRes.cookies, null);
    });

    await t.test('5. Duplicate email/username/mobile registration is rejected', async () => {
      const dummy = await userModel.create({
        fullName: 'Duplicate Check User',
        email: `existing_${timestamp}@jammit.io`,
        password: 'password123',
      });
      assert.ok(dummy.id);

      const dupEmail = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Duplicate',
          email: `existing_${timestamp}@jammit.io`,
          password: 'password123',
          confirmPassword: 'password123',
        },
      });
      assert.equal(dupEmail.status, 409);
      assert.equal(dupEmail.data.error.code, 'DUPLICATE_EMAIL');

      const dupUsername = await makeRequest('/api/auth/register', {
        method: 'POST',
        body: {
          fullName: 'Duplicate Username',
          username: testUsername,
          email: `fresh_${timestamp}@jammit.io`,
          mobile: `+9197${String(timestamp).slice(-8)}`,
          password: 'password123',
          confirmPassword: 'password123',
        },
      });
      assert.equal(dupUsername.status, 409);
      assert.equal(dupUsername.data.error.code, 'DUPLICATE_USERNAME');
    });

    await t.test('6. Email + password login works and rejects incorrect password', async () => {
      const okRes = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { email: testEmail, password: testPassword },
      });
      assert.equal(okRes.status, 200);
      assert.equal(okRes.data.data.user.email, testEmail);
      sessionToken = okRes.data.data.token;
      sessionCookie = okRes.cookies.split(';')[0];

      const badRes = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { email: testEmail, password: 'WrongPassword123!' },
      });
      assert.equal(badRes.status, 401);
      assert.equal(badRes.data.error.code, 'INVALID_CREDENTIALS');
    });

    await t.test('7. Forgot password verifies email + registered contact, rejects mismatch, and reset revokes prior sessions', async () => {
      const mismatch = await makeRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: testEmail, verificationContact: 'wrong_user_or_number' },
      });
      assert.equal(mismatch.status, 401);
      assert.equal(mismatch.data.error.code, 'INVALID_RECOVERY_DETAILS');

      const forgotOk = await makeRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: { email: testEmail, verificationContact: testMobile.replace('+91', '') },
      });
      assert.equal(forgotOk.status, 200);
      assert.ok(forgotOk.data.data.resetToken);
      resetToken = forgotOk.data.data.resetToken;

      const oldSessionBeforeReset = sessionToken;
      const resetRes = await makeRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { resetToken, newPassword, confirmPassword: newPassword },
      });
      assert.equal(resetRes.status, 200);
      assert.ok(resetRes.data.data.token);

      // Old session revoked
      const oldMe = await makeRequest('/api/auth/me', {
        headers: { Authorization: `Bearer ${oldSessionBeforeReset}` },
      });
      assert.equal(oldMe.status, 401);

      // Single-use reset token rejected on reuse
      const reuseRes = await makeRequest('/api/auth/reset-password', {
        method: 'POST',
        body: { resetToken, newPassword: 'AnotherPassword!99', confirmPassword: 'AnotherPassword!99' },
      });
      assert.equal(reuseRes.status, 400);
      assert.equal(reuseRes.data.error.code, 'INVALID_RESET_TOKEN');

      // New password works, old password rejected
      const oldLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { email: testEmail, password: testPassword },
      });
      assert.equal(oldLogin.status, 401);

      const newLogin = await makeRequest('/api/auth/login', {
        method: 'POST',
        body: { email: testEmail, password: newPassword },
      });
      assert.equal(newLogin.status, 200);
      sessionToken = newLogin.data.data.token;
      sessionCookie = newLogin.cookies.split(';')[0];
    });

    await t.test('8. /api/auth/me & Logout session checks work', async () => {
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
    await pool.end();
  }
});
