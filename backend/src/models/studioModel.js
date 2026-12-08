import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

function timeToMinutes(t) {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
}

export const studioModel = {
  async list({ search = '', studioType = '', areaId = null, city = 'pune', maxPrice = null, minRating = null, sortBy = 'featured', page = 1, limit = 20 }) {
    const pageSize = Math.min(50, Math.max(1, Number(limit)));
    const offset = (Math.max(1, Number(page)) - 1) * pageSize;

    let where = `WHERE s.status = 'active' AND c.is_active = 1`;
    const params = [];

    if (city && city !== 'pune') {
      const cityRow = await referenceModel.getCityByIdOrSlug(city);
      if (cityRow && !cityRow.is_active) {
        return { items: [], total: 0, cityComingSoon: true, cityName: cityRow.name };
      }
    }

    if (search) {
      where += ` AND (s.name LIKE ? OR s.address LIKE ? OR a.area_name LIKE ? OR EXISTS (SELECT 1 FROM studio_facilities sf WHERE sf.studio_id = s.id AND sf.facility_name LIKE ?))`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }
    if (studioType && studioType !== 'All') {
      where += ` AND s.studio_type = ?`;
      params.push(studioType);
    }
    if (areaId) {
      where += ` AND s.area_id = ?`;
      params.push(Number(areaId));
    }
    if (minRating) {
      where += ` AND s.average_rating >= ?`;
      params.push(Number(minRating));
    }
    if (maxPrice) {
      where += ` AND COALESCE((SELECT MIN(sp.amount) FROM studio_pricing sp WHERE sp.studio_id = s.id), 0) <= ?`;
      params.push(Number(maxPrice));
    }

    let orderClause = 'ORDER BY s.average_rating DESC, s.review_count DESC, s.id DESC';
    if (sortBy === 'price-low') orderClause = 'ORDER BY pricePerHour ASC, s.id DESC';
    else if (sortBy === 'price-high') orderClause = 'ORDER BY pricePerHour DESC, s.id DESC';
    else if (sortBy === 'rating') orderClause = 'ORDER BY s.average_rating DESC, s.review_count DESC';

    const [rows] = await pool.execute(
      `SELECT s.id, s.name, s.studio_type AS type, s.tagline, s.description, s.address,
              s.city_id AS cityId, c.city_name AS cityName, s.area_id AS areaId, a.area_name AS areaName,
              s.latitude, s.longitude, s.opening_hours AS openingHours, s.sound_profile AS soundProfile,
              s.audio_sample_url AS audioSampleUrl, s.audio_sample_title AS audioSampleTitle,
              s.owner_user_id AS ownerUserId, s.average_rating AS rating, s.review_count AS reviewCount,
              s.status, s.created_at AS createdAt,
              COALESCE((SELECT MIN(sp.amount) FROM studio_pricing sp WHERE sp.studio_id = s.id), 0) AS pricePerHour,
              (SELECT sm.media_url FROM studio_media sm WHERE sm.studio_id = s.id ORDER BY sm.is_primary DESC, sm.id ASC LIMIT 1) AS primaryImage
       FROM studios s
       INNER JOIN cities c ON c.id = s.city_id
       LEFT JOIN areas a ON a.id = s.area_id
       ${where}
       ${orderClause}
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM studios s
       INNER JOIN cities c ON c.id = s.city_id
       LEFT JOIN areas a ON a.id = s.area_id
       ${where}`,
      params
    );

    const enriched = await Promise.all(
      rows.map(async (r) => {
        const [facRows] = await pool.execute(
          `SELECT facility_name AS name, facility_type AS type FROM studio_facilities WHERE studio_id = ?`,
          [r.id]
        );
        return {
          ...r,
          id: Number(r.id),
          cityId: Number(r.cityId),
          areaId: r.areaId ? Number(r.areaId) : null,
          ownerUserId: Number(r.ownerUserId),
          rating: Number(r.rating || 0),
          reviewCount: Number(r.reviewCount || 0),
          pricePerHour: Number(r.pricePerHour || 0),
          location: r.areaName ? `${r.areaName}, ${r.cityName}` : r.address,
          amenities: facRows.filter((f) => f.type !== 'instrument').map((f) => f.name),
          instruments: facRows.filter((f) => f.type === 'instrument').map((f) => f.name),
        };
      })
    );

    return { items: enriched, total: Number(countRow?.total || 0), cityComingSoon: false };
  },

  async getById(studioId) {
    const [rows] = await pool.execute(
      `SELECT s.*, c.city_name AS cityName, a.area_name AS areaName, u.full_name AS ownerName, u.username AS ownerUsername
       FROM studios s
       INNER JOIN cities c ON c.id = s.city_id
       LEFT JOIN areas a ON a.id = s.area_id
       INNER JOIN users u ON u.id = s.owner_user_id
       WHERE s.id = ?
       LIMIT 1`,
      [studioId]
    );
    const studio = rows[0];
    if (!studio) return null;

    const [media] = await pool.execute(
      `SELECT id, media_url AS mediaUrl, media_type AS mediaType, is_primary AS isPrimary
       FROM studio_media WHERE studio_id = ? ORDER BY is_primary DESC, id ASC`,
      [studioId]
    );
    const [facilities] = await pool.execute(
      `SELECT id, facility_name AS name, facility_type AS type, description
       FROM studio_facilities WHERE studio_id = ? ORDER BY id ASC`,
      [studioId]
    );
    const [pricing] = await pool.execute(
      `SELECT id, pricing_type AS pricingType, amount, duration_minutes AS durationMinutes
       FROM studio_pricing WHERE studio_id = ? ORDER BY amount ASC`,
      [studioId]
    );
    const [availability] = await pool.execute(
      `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
              TIME_FORMAT(start_time, '%H:%i') AS startTime,
              TIME_FORMAT(end_time, '%H:%i') AS endTime,
              slot_status AS slotStatus
       FROM studio_availability
       WHERE studio_id = ? AND available_date >= CURDATE()
       ORDER BY available_date ASC, start_time ASC
       LIMIT 100`,
      [studioId]
    );
    const [reviews] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.created_at AS createdAt,
              u.full_name AS reviewerName, u.username AS reviewerUsername
       FROM reviews r
       INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = 'studio' AND r.target_id = ?
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [studioId]
    );

    return {
      id: Number(studio.id),
      name: studio.name,
      type: studio.studio_type,
      tagline: studio.tagline,
      description: studio.description,
      address: studio.address,
      cityId: Number(studio.city_id),
      cityName: studio.cityName,
      areaId: studio.area_id ? Number(studio.area_id) : null,
      areaName: studio.areaName,
      location: studio.areaName ? `${studio.areaName}, ${studio.cityName}` : studio.address,
      latitude: studio.latitude !== null ? Number(studio.latitude) : null,
      longitude: studio.longitude !== null ? Number(studio.longitude) : null,
      contactDetails: studio.contact_details,
      openingHours: studio.opening_hours,
      bookingRules: studio.booking_rules,
      soundProfile: studio.sound_profile,
      audioSampleUrl: studio.audio_sample_url,
      audioSampleTitle: studio.audio_sample_title,
      ownerUserId: Number(studio.owner_user_id),
      ownerName: studio.ownerName,
      ownerUsername: studio.ownerUsername,
      rating: Number(studio.average_rating || 0),
      reviewCount: Number(studio.review_count || 0),
      status: studio.status,
      pricePerHour: pricing[0] ? Number(pricing[0].amount) : 0,
      media: media.map((m) => ({ ...m, id: Number(m.id), isPrimary: Boolean(m.isPrimary) })),
      facilities: facilities.map((f) => ({ ...f, id: Number(f.id) })),
      pricing: pricing.map((p) => ({ ...p, id: Number(p.id), amount: Number(p.amount), durationMinutes: Number(p.durationMinutes) })),
      availability: availability.map((a) => ({ ...a, id: Number(a.id) })),
      reviews: reviews.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
    };
  },

  async create(ownerUserId, payload) {
    return withTransaction(async (conn) => {
      const activeCity = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug || 'pune', conn);

      let lat = payload.latitude || null;
      let lng = payload.longitude || null;
      if (payload.areaId && (!lat || !lng)) {
        const [[aRow]] = await conn.execute(`SELECT latitude, longitude FROM areas WHERE id = ? LIMIT 1`, [Number(payload.areaId)]);
        if (aRow) {
          lat = aRow.latitude;
          lng = aRow.longitude;
        }
      }

      const [result] = await conn.execute(
        `INSERT INTO studios
          (name, studio_type, tagline, description, address, city_id, area_id, latitude, longitude,
           contact_details, opening_hours, booking_rules, sound_profile, audio_sample_url, audio_sample_title, owner_user_id, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          payload.name.trim(),
          payload.studioType || 'Recording Studio',
          payload.tagline || null,
          payload.description || null,
          payload.address.trim(),
          activeCity.id,
          payload.areaId ? Number(payload.areaId) : null,
          lat,
          lng,
          payload.contactDetails || null,
          payload.openingHours || '09:00 AM - 11:00 PM',
          payload.bookingRules || '24-hour advance cancellation required for full refund.',
          payload.soundProfile || null,
          payload.audioSampleUrl || null,
          payload.audioSampleTitle || null,
          ownerUserId,
        ]
      );
      const studioId = result.insertId;

      if (Array.isArray(payload.media)) {
        for (let i = 0; i < payload.media.length; i++) {
          const m = payload.media[i];
          const url = typeof m === 'string' ? m : m.mediaUrl;
          if (!url) continue;
          await conn.execute(
            `INSERT INTO studio_media (studio_id, media_url, media_type, is_primary) VALUES (?, ?, ?, ?)`,
            [studioId, url, m.mediaType || 'image', i === 0 || m.isPrimary ? 1 : 0]
          );
        }
      }

      if (Array.isArray(payload.facilities)) {
        for (const f of payload.facilities) {
          const name = typeof f === 'string' ? f : f.name;
          if (!name) continue;
          await conn.execute(
            `INSERT INTO studio_facilities (studio_id, facility_name, facility_type, description) VALUES (?, ?, ?, ?)`,
            [studioId, name.trim(), f.type || 'equipment', f.description || null]
          );
        }
      }

      const pricingList = Array.isArray(payload.pricing) && payload.pricing.length > 0
        ? payload.pricing
        : [{ pricingType: 'hourly', amount: Number(payload.pricePerHour || 500), durationMinutes: 60 }];

      for (const p of pricingList) {
        await conn.execute(
          `INSERT INTO studio_pricing (studio_id, pricing_type, amount, duration_minutes) VALUES (?, ?, ?, ?)`,
          [studioId, p.pricingType || 'hourly', Number(p.amount), Number(p.durationMinutes || 60)]
        );
      }

      if (Array.isArray(payload.availability)) {
        for (const slot of payload.availability) {
          if (!slot.availableDate || !slot.startTime || !slot.endTime) continue;
          await conn.execute(
            `INSERT IGNORE INTO studio_availability (studio_id, available_date, start_time, end_time, slot_status)
             VALUES (?, ?, ?, ?, 'available')`,
            [studioId, slot.availableDate, slot.startTime, slot.endTime]
          );
        }
      }

      // Grant studio_owner role
      const [[roleRow]] = await conn.execute(`SELECT id FROM roles WHERE role_name = 'studio_owner' LIMIT 1`);
      if (roleRow) {
        await conn.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [ownerUserId, roleRow.id]);
      }

      return studioId;
    });
  },

  async addAvailabilitySlots(studioId, ownerUserId, slots) {
    const [[studio]] = await pool.execute(`SELECT id, owner_user_id FROM studios WHERE id = ? LIMIT 1`, [studioId]);
    if (!studio) throw new ApiError(404, 'Studio not found', 'STUDIO_NOT_FOUND');
    if (Number(studio.owner_user_id) !== Number(ownerUserId)) {
      throw new ApiError(403, 'Only the authorized studio manager can update availability', 'FORBIDDEN');
    }

    for (const slot of slots) {
      if (!slot.availableDate || !slot.startTime || !slot.endTime) continue;
      if (timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)) {
        throw new ApiError(400, 'End time must be after start time', 'VALIDATION_ERROR');
      }
      await pool.execute(
        `INSERT INTO studio_availability (studio_id, available_date, start_time, end_time, slot_status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE slot_status = VALUES(slot_status)`,
        [studioId, slot.availableDate, slot.startTime, slot.endTime, slot.slotStatus || 'available']
      );
    }

    const [updated] = await pool.execute(
      `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
              TIME_FORMAT(start_time, '%H:%i') AS startTime,
              TIME_FORMAT(end_time, '%H:%i') AS endTime,
              slot_status AS slotStatus
       FROM studio_availability WHERE studio_id = ? AND available_date >= CURDATE()
       ORDER BY available_date ASC, start_time ASC`,
      [studioId]
    );
    return updated.map((u) => ({ ...u, id: Number(u.id) }));
  },

  async createBooking({ studioId, userId, availabilityId = null, bookingDate, startTime, endTime, jamId = null }) {
    return withTransaction(async (conn) => {
      const [[studio]] = await conn.execute(
        `SELECT s.id, s.name, s.city_id, s.owner_user_id, s.status, c.is_active
         FROM studios s INNER JOIN cities c ON c.id = s.city_id
         WHERE s.id = ? LIMIT 1`,
        [studioId]
      );
      if (!studio || studio.status !== 'active') {
        throw new ApiError(404, 'Studio not found or inactive', 'STUDIO_NOT_FOUND');
      }
      if (!studio.is_active) {
        throw new ApiError(403, 'Studio bookings are currently enabled only in Pune.', 'CITY_NOT_OPERATIONAL');
      }

      let resolvedDate = bookingDate;
      let resolvedStart = startTime;
      let resolvedEnd = endTime;

      if (availabilityId) {
        const [[slot]] = await conn.execute(
          `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
                  TIME_FORMAT(start_time, '%H:%i') AS startTime,
                  TIME_FORMAT(end_time, '%H:%i') AS endTime,
                  slot_status
           FROM studio_availability
           WHERE id = ? AND studio_id = ?
           FOR UPDATE`,
          [availabilityId, studioId]
        );
        if (!slot) throw new ApiError(404, 'Availability slot not found', 'SLOT_NOT_FOUND');
        if (slot.slot_status !== 'available') {
          throw new ApiError(409, 'This studio time slot is no longer available', 'SLOT_UNAVAILABLE');
        }
        resolvedDate = slot.availableDate;
        resolvedStart = slot.startTime;
        resolvedEnd = slot.endTime;

        await conn.execute(`UPDATE studio_availability SET slot_status = 'booked' WHERE id = ?`, [availabilityId]);
      }

      if (!resolvedDate || !resolvedStart || !resolvedEnd) {
        throw new ApiError(400, 'Booking date, start time, and end time are required', 'VALIDATION_ERROR');
      }

      const durationMins = timeToMinutes(resolvedEnd) - timeToMinutes(resolvedStart);
      if (durationMins <= 0) {
        throw new ApiError(400, 'End time must be after start time', 'VALIDATION_ERROR');
      }

      // Prevent overlapping active bookings for this studio
      const [conflicts] = await conn.execute(
        `SELECT id FROM studio_bookings
         WHERE studio_id = ? AND booking_date = ?
           AND booking_status IN ('pending_payment', 'confirmed')
           AND start_time < ? AND end_time > ?
         FOR UPDATE`,
        [studioId, resolvedDate, resolvedEnd, resolvedStart]
      );
      if (conflicts.length > 0) {
        throw new ApiError(409, 'Selected time overlaps with an existing studio booking', 'BOOKING_CONFLICT');
      }

      // Compute price strictly on backend from studio_pricing
      const [[pricing]] = await conn.execute(
        `SELECT amount, duration_minutes FROM studio_pricing WHERE studio_id = ? ORDER BY duration_minutes ASC LIMIT 1`,
        [studioId]
      );
      const baseRate = pricing ? Number(pricing.amount) : 0;
      const baseMins = pricing ? Number(pricing.duration_minutes) : 60;
      const totalAmount = Number(((baseRate / baseMins) * durationMins).toFixed(2));
      const initialStatus = totalAmount > 0 ? 'pending_payment' : 'confirmed';

      const [bkRes] = await conn.execute(
        `INSERT INTO studio_bookings
          (studio_id, user_id, jam_id, availability_id, booking_date, start_time, end_time, total_amount, booking_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [studioId, userId, jamId, availabilityId, resolvedDate, resolvedStart, resolvedEnd, totalAmount, initialStatus]
      );

      const bookingId = bkRes.insertId;

      if (initialStatus === 'confirmed') {
        await notificationService.notify(
          {
            userId,
            type: 'studio_booking_confirmed',
            title: `Studio Booking Confirmed: ${studio.name}`,
            message: `Your slot on ${resolvedDate} (${resolvedStart} - ${resolvedEnd}) is confirmed.`,
            relatedEntityType: 'studio_booking',
            relatedEntityId: bookingId,
            sendEmail: true,
          },
          conn
        );
        await notificationService.notify(
          {
            userId: studio.owner_user_id,
            type: 'studio_booking_received',
            title: `New Studio Booking at ${studio.name}`,
            message: `Slot ${resolvedDate} (${resolvedStart} - ${resolvedEnd}) has been booked.`,
            relatedEntityType: 'studio_booking',
            relatedEntityId: bookingId,
          },
          conn
        );
      }

      return {
        id: Number(bookingId),
        studioId: Number(studioId),
        studioName: studio.name,
        userId: Number(userId),
        availabilityId: availabilityId ? Number(availabilityId) : null,
        bookingDate: resolvedDate,
        startTime: resolvedStart,
        endTime: resolvedEnd,
        totalAmount,
        bookingStatus: initialStatus,
      };
    });
  },

  async cancelBooking(bookingId, userId, reason = '') {
    return withTransaction(async (conn) => {
      const [[bk]] = await conn.execute(
        `SELECT sb.*, s.name AS studio_name, s.owner_user_id
         FROM studio_bookings sb
         INNER JOIN studios s ON s.id = sb.studio_id
         WHERE sb.id = ? FOR UPDATE`,
        [bookingId]
      );
      if (!bk) throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.user_id) !== Number(userId) && Number(bk.owner_user_id) !== Number(userId)) {
        throw new ApiError(403, 'Not authorized to cancel this booking', 'FORBIDDEN');
      }
      if (bk.booking_status === 'cancelled' || bk.booking_status === 'completed') {
        throw new ApiError(400, `Cannot cancel a ${bk.booking_status} booking`, 'INVALID_STATUS');
      }

      await conn.execute(
        `UPDATE studio_bookings SET booking_status = 'cancelled', cancellation_reason = ? WHERE id = ?`,
        [reason || null, bookingId]
      );
      if (bk.availability_id) {
        await conn.execute(`UPDATE studio_availability SET slot_status = 'available' WHERE id = ?`, [bk.availability_id]);
      }

      await notificationService.notify(
        {
          userId: bk.user_id,
          type: 'studio_booking_cancelled',
          title: `Booking Cancelled: ${bk.studio_name}`,
          message: `Your studio booking on ${bk.booking_date} was cancelled.`,
          relatedEntityType: 'studio_booking',
          relatedEntityId: bookingId,
        },
        conn
      );

      return { id: Number(bookingId), bookingStatus: 'cancelled' };
    });
  },

  async completeBooking(bookingId, actorUserId) {
    const [[bk]] = await pool.execute(
      `SELECT sb.*, s.owner_user_id FROM studio_bookings sb INNER JOIN studios s ON s.id = sb.studio_id WHERE sb.id = ? LIMIT 1`,
      [bookingId]
    );
    if (!bk) throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
    if (Number(bk.owner_user_id) !== Number(actorUserId)) {
      throw new ApiError(403, 'Only studio owner can mark booking completed', 'FORBIDDEN');
    }
    if (bk.booking_status !== 'confirmed') {
      throw new ApiError(400, 'Only confirmed bookings can be marked completed', 'INVALID_STATUS');
    }
    await pool.execute(`UPDATE studio_bookings SET booking_status = 'completed' WHERE id = ?`, [bookingId]);
    return { id: Number(bookingId), bookingStatus: 'completed' };
  },

  async listUserBookings(userId) {
    const [rows] = await pool.execute(
      `SELECT sb.id, sb.studio_id AS studioId, s.name AS studioName, s.address, a.area_name AS areaName,
              DATE_FORMAT(sb.booking_date, '%Y-%m-%d') AS bookingDate,
              TIME_FORMAT(sb.start_time, '%H:%i') AS startTime,
              TIME_FORMAT(sb.end_time, '%H:%i') AS endTime,
              sb.total_amount AS totalAmount, sb.booking_status AS bookingStatus, sb.payment_id AS paymentId,
              (SELECT sm.media_url FROM studio_media sm WHERE sm.studio_id = s.id ORDER BY sm.is_primary DESC, sm.id ASC LIMIT 1) AS image
       FROM studio_bookings sb
       INNER JOIN studios s ON s.id = sb.studio_id
       LEFT JOIN areas a ON a.id = s.area_id
       WHERE sb.user_id = ?
       ORDER BY sb.booking_date DESC, sb.start_time DESC`,
      [userId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id), studioId: Number(r.studioId), totalAmount: Number(r.totalAmount) }));
  },

  async listManagedStudios(ownerUserId) {
    const [studios] = await pool.execute(
      `SELECT s.id, s.name, s.studio_type AS type, s.address, s.status, s.average_rating AS rating, s.review_count AS reviewCount
       FROM studios s WHERE s.owner_user_id = ? ORDER BY s.id DESC`,
      [ownerUserId]
    );
    for (const st of studios) {
      st.id = Number(st.id);
      st.rating = Number(st.rating || 0);
      st.reviewCount = Number(st.reviewCount || 0);
      const [bookings] = await pool.execute(
        `SELECT sb.id, DATE_FORMAT(sb.booking_date, '%Y-%m-%d') AS bookingDate,
                TIME_FORMAT(sb.start_time, '%H:%i') AS startTime,
                TIME_FORMAT(sb.end_time, '%H:%i') AS endTime,
                sb.total_amount AS totalAmount, sb.booking_status AS bookingStatus,
                u.full_name AS customerName, u.username AS customerUsername
         FROM studio_bookings sb
         INNER JOIN users u ON u.id = sb.user_id
         WHERE sb.studio_id = ?
         ORDER BY sb.booking_date DESC, sb.start_time DESC`,
        [st.id]
      );
      st.bookings = bookings.map((b) => ({ ...b, id: Number(b.id), totalAmount: Number(b.totalAmount) }));
    }
    return studios;
  },
};
