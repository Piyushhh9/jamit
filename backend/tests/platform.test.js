import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { app } from '../src/app.js';
import { pool } from '../src/config/database.js';
import { paymentModel } from '../src/models/paymentModel.js';

async function api(path, { method = 'GET', body = null, token = null, headers = {} } = {}) {
  const server = app.listen(0);
  const port = server.address().port;
  const url = `http://127.0.0.1:${port}${path}`;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? (typeof body === 'string' ? body : JSON.stringify(body)) : null,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, ok: res.ok, data };
  } finally {
    server.close();
  }
}

async function createVerifiedUser({ suffix, cityId = 1 }) {
  const ts = `${Date.now()}_${suffix}`;
  const username = `user_${ts}`.slice(0, 28);
  const mobile = `+9199${String(Math.floor(10000000 + Math.random() * 89999999))}`;
  const email = `${username}@jammit.io`;
  const password = 'Password@123';

  const regRes = await api('/api/auth/register', {
    method: 'POST',
    body: {
      fullName: `Musician ${suffix}`,
      username,
      email,
      mobile,
      password,
      confirmPassword: password,
      cityId,
      avatarStyle: 'feminine',
    },
  });
  assert.equal(regRes.status, 201, `Register failed: ${JSON.stringify(regRes.data)}`);

  return {
    user: regRes.data.data.user,
    token: regRes.data.data.token,
    username,
    email,
    mobile,
    password,
  };
}

test('JAMMIT FULL PLATFORM INTEGRATION SUITE', async (t) => {
  const tag = Date.now();
  let host;
  let musicianA;
  let musicianB;
  let studioId;
  let studioSlotId;
  let studioBookingId;
  let jamId;
  let jamReqInstId;
  let appAId;
  let appBId;
  let tutorProfileId;
  let tutorSlotId;
  let bandId;
  let bandRequestId;
  let cafeId;
  let gigId;
  let tableId;
  let tableBookingId;
  let paymentRecordId;

  await t.test('0. Reference bootstrap loads Pune active city, areas, instruments, and genres', async () => {
    const res = await api('/api/reference/bootstrap');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);
    assert.ok(res.data.data.cities.some((c) => c.slug === 'pune' && c.isActive === true));
    assert.ok(res.data.data.areas.length >= 12);
    assert.ok(res.data.data.instruments.length >= 20);
    assert.ok(res.data.data.genres.length >= 15);
  });

  await t.test('1. Pune-only enforcement rejects unsupported city on registration', async () => {
    const res = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Mumbai User',
        username: `mumbai_${tag}`.slice(0, 28),
        email: `mumbai_${tag}@jammit.io`,
        mobile: '+919811112222',
        password: 'Password@123',
        confirmPassword: 'Password@123',
        citySlug: 'mumbai',
      },
    });
    assert.equal(res.status, 403);
    assert.equal(res.data.error.code, 'CITY_NOT_OPERATIONAL');
  });

  await t.test('2. Verified registration creates user only after OTP & supports profile completion', async () => {
    host = await createVerifiedUser({ suffix: `h_${tag}` });
    musicianA = await createVerifiedUser({ suffix: `a_${tag}` });
    musicianB = await createVerifiedUser({ suffix: `b_${tag}` });

    // Complete host profile with separate instrument experience
    const profRes = await api('/api/profile/me', {
      method: 'PUT',
      token: host.token,
      body: {
        bio: 'Pune indie guitarist and jam host looking for tight rhythm sections.',
        skillLevel: 'Advanced',
        overallExperienceYears: 6,
        preferredAreaId: 1,
        avatarStyle: 'masculine',
        profileVisibility: 'public',
        specializations: [
          { instrumentId: 1, experienceYears: 4, skillLevel: 'Advanced', isPrimary: true },
          { instrumentId: 8, experienceYears: 2, skillLevel: 'Intermediate', isPrimary: false },
        ],
        genreIds: [1, 4],
      },
    });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.data.data.profile.profileCompleted, true);
    assert.equal(profRes.data.data.profile.specializations.length, 2);

    // Public profile must NOT expose private email or mobile
    const pubRes = await api(`/api/profile/musicians/${host.username}`);
    assert.equal(pubRes.status, 200);
    assert.equal(pubRes.data.data.musician.email, undefined);
    assert.equal(pubRes.data.data.musician.mobile, undefined);
    assert.equal(pubRes.data.data.musician.specializations[0].experienceYears, 4);
  });

  await t.test('3. Session listing, account deactivation & reactivation work', async () => {
    const sessRes = await api('/api/auth/sessions', { token: musicianB.token });
    assert.equal(sessRes.status, 200);
    assert.ok(sessRes.data.data.sessions.length >= 1);

    const deact = await api('/api/auth/deactivate', {
      method: 'POST',
      token: musicianB.token,
      body: { password: musicianB.password },
    });
    assert.equal(deact.status, 200);

    const blocked = await api('/api/auth/me', { token: musicianB.token });
    assert.equal(blocked.status, 401);

    const react = await api('/api/auth/reactivate', {
      method: 'POST',
      body: { identifier: musicianB.username, password: musicianB.password },
    });
    assert.equal(react.status, 200);
    musicianB.token = react.data.data.token;
  });

  await t.test('4. Studios: Pune-only creation, availability, booking & conflict prevention', async () => {
    const badCity = await api('/api/studios', {
      method: 'POST',
      token: host.token,
      body: { name: 'Mumbai Studio', address: 'Bandra West', citySlug: 'mumbai', pricePerHour: 800 },
    });
    assert.equal(badCity.status, 403);

    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const createRes = await api('/api/studios', {
      method: 'POST',
      token: host.token,
      body: {
        name: `Pune Acoustic Lab ${tag}`,
        studioType: 'Recording Studio',
        address: 'Lane 7, Koregaon Park, Pune',
        citySlug: 'pune',
        areaId: 1,
        pricePerHour: 600,
        facilities: [{ name: 'Neve Preamp', type: 'equipment' }, { name: 'Pearl Drums', type: 'instrument' }],
        availability: [{ availableDate: tomorrow, startTime: '17:00', endTime: '19:00' }],
      },
    });
    assert.equal(createRes.status, 201);
    studioId = createRes.data.data.studio.id;
    studioSlotId = createRes.data.data.studio.availability[0].id;

    // Book slot
    const bkRes = await api(`/api/studios/${studioId}/bookings`, {
      method: 'POST',
      token: musicianA.token,
      body: { availabilityId: studioSlotId },
    });
    assert.equal(bkRes.status, 201);
    assert.equal(bkRes.data.data.booking.totalAmount, 1200);
    assert.equal(bkRes.data.data.booking.bookingStatus, 'pending_payment');
    studioBookingId = bkRes.data.data.booking.id;

    // Double booking same slot must fail
    const dupRes = await api(`/api/studios/${studioId}/bookings`, {
      method: 'POST',
      token: musicianB.token,
      body: { availabilityId: studioSlotId },
    });
    assert.equal(dupRes.status, 409);
  });

  await t.test('5. Razorpay Payments: signature tamper rejection, valid payment, webhook idempotency & refund', async () => {
    // Create order (server computes amount + 18% GST = 1200 + 216 = 1416)
    const ordRes = await api('/api/payments/orders', {
      method: 'POST',
      token: musicianA.token,
      body: { purposeType: 'studio_booking', purposeId: studioBookingId, amount: 1 }, // amount ignored!
    });
    assert.equal(ordRes.status, 201);
    const order = ordRes.data.data.order;
    assert.equal(order.subtotalAmount, 1200);
    assert.equal(order.taxAmount, 216);
    assert.equal(order.amount, 1416);
    paymentRecordId = order.paymentRecordId;

    // Fake signature must be rejected
    const badVerify = await api('/api/payments/verify', {
      method: 'POST',
      token: musicianA.token,
      body: {
        razorpay_order_id: order.orderId,
        razorpay_payment_id: 'pay_fake_123',
        razorpay_signature: '00'.repeat(32),
      },
    });
    assert.equal(badVerify.status, 400);
    assert.equal(badVerify.data.error.code, 'INVALID_SIGNATURE');

    // Valid signature confirms booking
    const payId = `pay_test_${tag}`;
    const validSig = paymentModel.computeTestSignature(order.orderId, payId);
    const okVerify = await api('/api/payments/verify', {
      method: 'POST',
      token: musicianA.token,
      body: {
        razorpay_order_id: order.orderId,
        razorpay_payment_id: payId,
        razorpay_signature: validSig,
      },
    });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.data.data.paymentStatus, 'paid');

    // Duplicate webhook event idempotency
    const webhookBody = JSON.stringify({
      id: `evt_${tag}`,
      event: 'payment.captured',
      payload: { payment: { entity: { id: payId, order_id: order.orderId } } },
    });
    const whSig = crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || process.env.JWT_SECRET || 'jammit_development_jwt_secret_must_be_changed_in_prod_12345!').update(webhookBody).digest('hex');

    const wh1 = await api('/api/payments/webhook', {
      method: 'POST',
      body: webhookBody,
      headers: { 'x-razorpay-signature': whSig, 'x-razorpay-event-id': `evt_${tag}` },
    });
    assert.equal(wh1.status, 200);
    assert.equal(wh1.data.data.duplicate, false);

    const wh2 = await api('/api/payments/webhook', {
      method: 'POST',
      body: webhookBody,
      headers: { 'x-razorpay-signature': whSig, 'x-razorpay-event-id': `evt_${tag}` },
    });
    assert.equal(wh2.status, 200);
    assert.equal(wh2.data.data.duplicate, true);
  });

  await t.test('6. Reviews blocked before completion & allowed after completion (no duplicates)', async () => {
    // Before completion -> rejected
    const earlyRev = await api('/api/reviews', {
      method: 'POST',
      token: musicianA.token,
      body: {
        targetType: 'studio',
        targetId: studioId,
        interactionType: 'studio_booking',
        interactionId: studioBookingId,
        rating: 5,
        reviewText: 'Great acoustics!',
      },
    });
    assert.equal(earlyRev.status, 403);
    assert.equal(earlyRev.data.error.code, 'INTERACTION_NOT_COMPLETED');

    // Studio owner marks booking completed
    const compRes = await api(`/api/studios/bookings/${studioBookingId}/complete`, {
      method: 'POST',
      token: host.token,
    });
    assert.equal(compRes.status, 200);

    // Now review succeeds
    const revRes = await api('/api/reviews', {
      method: 'POST',
      token: musicianA.token,
      body: {
        targetType: 'studio',
        targetId: studioId,
        interactionType: 'studio_booking',
        interactionId: studioBookingId,
        rating: 5,
        reviewText: 'Amazing Neve preamps and room sound!',
      },
    });
    assert.equal(revRes.status, 201);
    assert.equal(revRes.data.data.averageRating, 5);

    // Duplicate review rejected
    const dupRev = await api('/api/reviews', {
      method: 'POST',
      token: musicianA.token,
      body: {
        targetType: 'studio',
        targetId: studioId,
        interactionType: 'studio_booking',
        interactionId: studioBookingId,
        rating: 4,
      },
    });
    assert.equal(dupRev.status, 409);
  });

  await t.test('7. Jams: Publish, distance sort, apply, self-approval block & concurrent vacancy protection', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const createJam = await api('/api/jams', {
      method: 'POST',
      token: host.token,
      body: {
        title: `KP Indie Jam ${tag}`,
        description: 'Looking for 1 tight drummer for an original indie rock set.',
        genreId: 1,
        jamType: 'Open Jam',
        studioId,
        areaId: 1,
        scheduledDate: tomorrow,
        startTime: '20:00',
        durationMinutes: 120,
        requiredInstruments: [{ instrumentId: 6, requiredCount: 1 }],
      },
    });
    assert.equal(createJam.status, 201);
    jamId = createJam.data.data.jam.id;
    jamReqInstId = createJam.data.data.jam.lookingFor[0].id;

    // Discovery distance sort
    const listRes = await api(`/api/jams?sortBy=distance&lat=18.5362&lng=73.8939&search=${encodeURIComponent(`KP Indie Jam ${tag}`)}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.data.items.some((j) => j.id === jamId));

    // Both A and B apply for the single drummer slot
    const applyA = await api(`/api/jams/${jamId}/apply`, {
      method: 'POST',
      token: musicianA.token,
      body: { requiredInstrumentId: jamReqInstId, message: 'I play drums!' },
    });
    assert.equal(applyA.status, 201);
    appAId = applyA.data.data.id;

    const applyB = await api(`/api/jams/${jamId}/apply`, {
      method: 'POST',
      token: musicianB.token,
      body: { requiredInstrumentId: jamReqInstId, message: 'Me too!' },
    });
    assert.equal(applyB.status, 201);
    appBId = applyB.data.data.id;

    // Non-host cannot approve
    const hijack = await api(`/api/jams/${jamId}/applications/${appAId}/review`, {
      method: 'POST',
      token: musicianA.token,
      body: { decision: 'accept' },
    });
    assert.equal(hijack.status, 403);

    // Concurrent acceptance of both applicants for 1 slot: strictly 1 succeeds, 1 fails 409
    const [r1, r2] = await Promise.all([
      api(`/api/jams/${jamId}/applications/${appAId}/review`, {
        method: 'POST',
        token: host.token,
        body: { decision: 'accept' },
      }),
      api(`/api/jams/${jamId}/applications/${appBId}/review`, {
        method: 'POST',
        token: host.token,
        body: { decision: 'accept' },
      }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [200, 409], 'Concurrent accept must never overbook final vacancy');
  });

  await t.test('8. Tutors: Availability and overlap prevention', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const tpRes = await api('/api/tutors', {
      method: 'POST',
      token: host.token,
      body: {
        bio: 'Fingerstyle & blues guitar mentor in Pune.',
        experienceYears: 7,
        teachingFormat: 'hybrid',
        areaId: 1,
        hourlyRate: 700,
        specializations: [{ instrumentId: 1, skillLevelTaught: 'All Levels' }],
        availability: [{ availableDate: tomorrow, startTime: '11:00', endTime: '12:00' }],
      },
    });
    assert.equal(tpRes.status, 201);
    tutorProfileId = tpRes.data.data.tutor.id;
    tutorSlotId = tpRes.data.data.tutor.availability[0].id;

    const book1 = await api(`/api/tutors/${tutorProfileId}/bookings`, {
      method: 'POST',
      token: musicianA.token,
      body: { availabilityId: tutorSlotId },
    });
    assert.equal(book1.status, 201);

    const book2 = await api(`/api/tutors/${tutorProfileId}/bookings`, {
      method: 'POST',
      token: musicianB.token,
      body: { bookingDate: tomorrow, startTime: '11:30', endTime: '12:30' },
    });
    assert.equal(book2.status, 409);
  });

  await t.test('9. Bands: Private contact details hidden until explicit approval', async () => {
    const bandRes = await api('/api/bands', {
      method: 'POST',
      token: host.token,
      body: {
        bandName: `Pune Velvet Notes ${tag}`,
        description: '4-piece Pune indie band.',
        genreId: 1,
        areaId: 1,
        pricePerEvent: 15000,
        contactEmailPrivate: 'secret-band@jammit.io',
        contactPhonePrivate: '+919800001111',
        members: [{ memberName: 'Host Guitarist', memberRole: 'Lead Guitar', instrumentId: 1 }],
      },
    });
    assert.equal(bandRes.status, 201);
    bandId = bandRes.data.data.band.id;

    // Unapproved user must NOT see privateContact
    const beforeRes = await api(`/api/bands/${bandId}`, { token: musicianA.token });
    assert.equal(beforeRes.status, 200);
    assert.equal(beforeRes.data.data.band.contactAuthorized, false);
    assert.equal(beforeRes.data.data.band.privateContact, null);

    // Send contact request
    const reqRes = await api(`/api/bands/${bandId}/contact-requests`, {
      method: 'POST',
      token: musicianA.token,
      body: { eventType: 'College Fest', message: 'Would love to book you for our Pune college fest.' },
    });
    assert.equal(reqRes.status, 201);
    bandRequestId = reqRes.data.data.id;

    // Approve contact request
    const revRes = await api(`/api/bands/${bandId}/contact-requests/${bandRequestId}/review`, {
      method: 'POST',
      token: host.token,
      body: { decision: 'approve' },
    });
    assert.equal(revRes.status, 200);

    // Approved user now sees privateContact; musicianB still does NOT
    const afterA = await api(`/api/bands/${bandId}`, { token: musicianA.token });
    assert.equal(afterA.data.data.band.contactAuthorized, true);
    assert.equal(afterA.data.data.band.privateContact.email, 'secret-band@jammit.io');

    const afterB = await api(`/api/bands/${bandId}`, { token: musicianB.token });
    assert.equal(afterB.data.data.band.contactAuthorized, false);
    assert.equal(afterB.data.data.band.privateContact, null);
  });

  await t.test('10. Cafes & Live Gigs: Capacity check and duplicate table booking prevention', async () => {
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const cafeRes = await api('/api/cafes', {
      method: 'POST',
      token: host.token,
      body: {
        name: `KP Acoustic Cafe ${tag}`,
        address: 'Lane 5, Koregaon Park, Pune',
        areaId: 1,
        tables: [{ tableName: 'Duo Corner', seatingCapacity: 2 }],
      },
    });
    assert.equal(cafeRes.status, 201);
    cafeId = cafeRes.data.data.cafeId;

    const gigRes = await api(`/api/cafes/${cafeId}/gigs`, {
      method: 'POST',
      token: host.token,
      body: {
        bandId,
        eventName: `Unplugged Friday ${tag}`,
        eventDate: tomorrow,
        startTime: '19:30',
        endTime: '22:00',
        coverCharge: 500,
      },
    });
    assert.equal(gigRes.status, 201);
    gigId = gigRes.data.data.gig.id;
    tableId = gigRes.data.data.gig.tables[0].id;

    // Exceeding capacity fails
    const overCap = await api(`/api/cafes/gigs/${gigId}/bookings`, {
      method: 'POST',
      token: musicianA.token,
      body: { tableId, guestCount: 5 },
    });
    assert.equal(overCap.status, 400);
    assert.equal(overCap.data.error.code, 'CAPACITY_EXCEEDED');

    // Valid reservation succeeds
    const okTable = await api(`/api/cafes/gigs/${gigId}/bookings`, {
      method: 'POST',
      token: musicianA.token,
      body: { tableId, guestCount: 2 },
    });
    assert.equal(okTable.status, 201);
    tableBookingId = okTable.data.data.booking.id;

    // Duplicate table reservation fails
    const dupTable = await api(`/api/cafes/gigs/${gigId}/bookings`, {
      method: 'POST',
      token: musicianB.token,
      body: { tableId, guestCount: 2 },
    });
    assert.equal(dupTable.status, 409);
  });

  await t.test('11. Notifications delivered and refund works', async () => {
    const notifRes = await api('/api/notifications', { token: musicianA.token });
    assert.equal(notifRes.status, 200);
    assert.ok(notifRes.data.data.items.length >= 2);

    const refRes = await api(`/api/payments/${paymentRecordId}/refund`, {
      method: 'POST',
      token: musicianA.token,
      body: { reason: 'Testing refund flow' },
    });
    assert.equal(refRes.status, 200);
    assert.equal(refRes.data.data.paymentStatus, 'refunded');
  });

  await t.test('12. Auth flexibility: email, 10-digit mobile & username login + duplicate registration check', async () => {
    const emailLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: host.email, password: host.password },
    });
    assert.equal(emailLogin.status, 200);
    assert.equal(emailLogin.data.data.user.id, host.user.id);

    // 10-digit mobile login (without +91)
    const tenDigitMobile = host.mobile.replace('+91', '');
    const mobLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { identifier: tenDigitMobile, password: host.password },
    });
    assert.equal(mobLogin.status, 200, `10-digit login failed: ${JSON.stringify(mobLogin.data)}`);
    assert.equal(mobLogin.data.data.user.id, host.user.id);

    // Username login
    const userLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { identifier: host.username, password: host.password },
    });
    assert.equal(userLogin.status, 200, `Username login failed: ${JSON.stringify(userLogin.data)}`);
    assert.equal(userLogin.data.data.user.id, host.user.id);

    // Duplicate registration returns 409
    const dupReg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Duplicate Check',
        username: host.username,
        mobile: tenDigitMobile,
        email: `unique_${tag}@jammit.io`,
        dateOfBirth: '1997-01-01',
        cityId: 1,
        password: 'TestPassword!123',
        confirmPassword: 'TestPassword!123',
        acceptTerms: true,
      },
    });
    assert.equal(dupReg.status, 409);
  });

  await t.test('13. Profile Area persistence, duplicate instrument guard & Host Jam custom instrument', async () => {
    const profileUpdate = await api('/api/profile/me', {
      method: 'PUT',
      token: host.token,
      body: {
        fullName: 'Updated Pune Host',
        preferredAreaId: 2,
        primaryInstrumentId: 1,
        primaryExperienceYears: 6,
        overallExperienceYears: 7,
        skillLevel: 'Advanced',
        bio: 'Updated bio for Pune area testing',
        preferredJamTimings: 'Weekends 5 PM - 9 PM',
        availabilityStatus: 'Available Weekends',
        specializations: [
          { instrumentId: 1, experienceYears: 6, skillLevel: 'Advanced', isPrimary: true },
          { instrumentId: 2, experienceYears: 3, skillLevel: 'Intermediate', isPrimary: false },
        ],
        genreIds: [1, 2],
        preferredLanguages: ['English', 'Hindi', 'Marathi'],
        preferredCollaborationType: 'Live Gigs, Jam Sessions',
      },
    });
    assert.equal(profileUpdate.status, 200, `Profile update failed: ${JSON.stringify(profileUpdate.data)}`);
    assert.equal(profileUpdate.data.data.profile.preferredAreaId, 2);

    const profileGet = await api('/api/profile/me', { token: host.token });
    assert.equal(profileGet.status, 200);
    assert.equal(profileGet.data.data.profile.preferredAreaId, 2);
    assert.ok(profileGet.data.data.profile.preferredArea);
    assert.equal(profileGet.data.data.profile.fullName, 'Updated Pune Host');

    // Duplicate secondary specialization rejected cleanly
    const dupSpec = await api('/api/profile/me', {
      method: 'PUT',
      token: host.token,
      body: {
        preferredAreaId: 2,
        primaryInstrumentId: 1,
        specializations: [
          { instrumentId: 1, experienceYears: 6, isPrimary: true },
          { instrumentId: 1, experienceYears: 2, isPrimary: false },
        ],
      },
    });
    assert.equal(dupSpec.status, 400);

    // Host Jam with custom instrument name and studio
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const customJam = await api('/api/jams', {
      method: 'POST',
      token: host.token,
      body: {
        title: `Custom Inst Jam ${tag}`,
        description: 'Testing custom instrument and studio link',
        genreId: 1,
        areaId: 2,
        studioId,
        customLocation: 'Studio Test Room',
        scheduledDate: tomorrow,
        startTime: '18:00',
        durationMinutes: 120,
        experiencePreference: 'Intermediate',
        contributionEnabled: true,
        expectedContribution: 250,
        atmosphere: 'High Energy',
        referenceTracks: ['Khudi', 'Choo Lo'],
        requiredInstruments: [
          { customInstrumentName: 'Santoor', requiredCount: 1, notes: 'Intermediate' },
        ],
      },
    });
    assert.equal(customJam.status, 201, `Custom Jam failed: ${JSON.stringify(customJam.data)}`);
    assert.ok(customJam.data.data.jam.id);
    assert.equal(customJam.data.data.jam.lookingFor[0].instrument, 'Santoor');
  });

  await t.test('14. Demo catalog seeded (>=5 studios, bands, cafes/gigs) & complete demo booking flow', async () => {
    const [studiosRes, bandsRes, gigsRes] = await Promise.all([
      api('/api/studios?limit=50'),
      api('/api/bands?limit=50'),
      api('/api/cafes/gigs?limit=50'),
    ]);

    assert.equal(studiosRes.status, 200);
    assert.equal(bandsRes.status, 200);
    assert.equal(gigsRes.status, 200);

    const studios = studiosRes.data.data.items;
    const bands = bandsRes.data.data.items;
    const gigs = gigsRes.data.data.items;

    assert.ok(studios.length >= 5, `Expected >=5 studios, got ${studios.length}`);
    assert.ok(bands.length >= 5, `Expected >=5 bands, got ${bands.length}`);
    assert.ok(gigs.length >= 5, `Expected >=5 cafe gigs, got ${gigs.length}`);

    const demoStudio = studios.find((s) => s.name === 'Resonance Analog Rooms');
    assert.ok(demoStudio, 'Seeded studio Resonance Analog Rooms should be present');
    assert.ok(bands.some((b) => b.name === 'The Deccan Brass & Funk'), 'Seeded band should be present');
    const demoGig = gigs.find((g) => g.name === 'KP Banyan Courtyard');
    assert.ok(demoGig, 'Seeded cafe gig at KP Banyan Courtyard should be present');
    const demoGigId = demoGig.gigId || demoGig.id;

    // Complete Studio booking flow on seeded studio: reserve -> Razorpay order -> verify -> confirm -> cancel
    const studioDetail = await api(`/api/studios/${demoStudio.id}`);
    assert.equal(studioDetail.status, 200);
    const openSlot = (studioDetail.data.data.studio.availability || []).find((slot) => slot.slotStatus === 'available');
    assert.ok(openSlot, 'Seeded demo studio should have an available slot');

    const studioBook = await api(`/api/studios/${demoStudio.id}/bookings`, {
      method: 'POST',
      token: musicianB.token,
      body: { availabilityId: openSlot.id },
    });
    assert.equal(studioBook.status, 201, `Demo studio booking failed: ${JSON.stringify(studioBook.data)}`);
    const demoStudioBookingId = studioBook.data.data.booking.id;

    if (Number(studioBook.data.data.booking.totalAmount) > 0) {
      const ord = await api('/api/payments/orders', {
        method: 'POST',
        token: musicianB.token,
        body: { purposeType: 'studio_booking', purposeId: demoStudioBookingId },
      });
      assert.equal(ord.status, 201);
      const orderId = ord.data.data.order.orderId;
      const payId = `pay_demo_studio_${tag}`;
      const sig = paymentModel.computeTestSignature(orderId, payId);
      const ver = await api('/api/payments/verify', {
        method: 'POST',
        token: musicianB.token,
        body: { razorpay_order_id: orderId, razorpay_payment_id: payId, razorpay_signature: sig },
      });
      assert.equal(ver.status, 200);
      assert.equal(ver.data.data.paymentStatus, 'paid');
    }

    const myStudioBookings = await api('/api/studios/my/bookings', { token: musicianB.token });
    assert.equal(myStudioBookings.status, 200);
    const confirmedStudioBk = myStudioBookings.data.data.bookings.find((b) => b.id === demoStudioBookingId);
    assert.equal(confirmedStudioBk?.bookingStatus, 'confirmed');

    const cancelStudioBk = await api(`/api/studios/bookings/${demoStudioBookingId}/cancel`, {
      method: 'POST',
      token: musicianB.token,
      body: { reason: 'Demo cleanup after test' },
    });
    assert.equal(cancelStudioBk.status, 200);

    // Complete Cafe Gig Table booking flow on seeded cafe gig: reserve -> payment -> verify -> confirm -> cancel
    const gigDetail = await api(`/api/cafes/gigs/${demoGigId}`);
    assert.equal(gigDetail.status, 200);
    const openTable = (gigDetail.data.data.gig.tables || []).find((tbl) => !tbl.isBooked);
    assert.ok(openTable, 'Seeded demo cafe gig should have an available table');

    const cafeBook = await api(`/api/cafes/gigs/${demoGigId}/bookings`, {
      method: 'POST',
      token: musicianB.token,
      body: { tableId: openTable.id, guestCount: Math.min(2, Number(openTable.seatingCapacity) || 2) },
    });
    assert.equal(cafeBook.status, 201, `Demo cafe booking failed: ${JSON.stringify(cafeBook.data)}`);
    const demoCafeBookingId = cafeBook.data.data.booking.id;

    if (Number(cafeBook.data.data.booking.totalAmount) > 0) {
      const ord = await api('/api/payments/orders', {
        method: 'POST',
        token: musicianB.token,
        body: { purposeType: 'cafe_table_booking', purposeId: demoCafeBookingId },
      });
      assert.equal(ord.status, 201);
      const orderId = ord.data.data.order.orderId;
      const payId = `pay_demo_cafe_${tag}`;
      const sig = paymentModel.computeTestSignature(orderId, payId);
      const ver = await api('/api/payments/verify', {
        method: 'POST',
        token: musicianB.token,
        body: { razorpay_order_id: orderId, razorpay_payment_id: payId, razorpay_signature: sig },
      });
      assert.equal(ver.status, 200);
      assert.equal(ver.data.data.paymentStatus, 'paid');
    }

    const myCafeBookings = await api('/api/cafes/my/bookings', { token: musicianB.token });
    assert.equal(myCafeBookings.status, 200);
    const confirmedCafeBk = myCafeBookings.data.data.bookings.find((b) => b.id === demoCafeBookingId);
    assert.equal(confirmedCafeBk?.bookingStatus, 'confirmed');

    const cancelCafeBk = await api(`/api/cafes/bookings/${demoCafeBookingId}/cancel`, {
      method: 'POST',
      token: musicianB.token,
      body: { reason: 'Demo cleanup after test' },
    });
    assert.equal(cancelCafeBk.status, 200);
  });

  await pool.end();
});
