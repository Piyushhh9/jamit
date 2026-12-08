import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

function timeToMinutes(t) {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
}

export const tutorModel = {
  async list({ search = '', instrumentId = null, maxPrice = null, minExperience = null, areaId = null, format = '', city = 'pune', page = 1, limit = 20 }) {
    if (city && city !== 'pune') {
      const cityRow = await referenceModel.getCityByIdOrSlug(city);
      if (cityRow && !cityRow.is_active) {
        return { items: [], total: 0, cityComingSoon: true, cityName: cityRow.name };
      }
    }

    const pageSize = Math.min(50, Math.max(1, Number(limit)));
    const offset = (Math.max(1, Number(page)) - 1) * pageSize;

    let where = `WHERE tp.approval_status = 'approved' AND c.is_active = 1`;
    const params = [];

    if (search) {
      where += ` AND (COALESCE(tp.display_name, u.full_name) LIKE ? OR tp.bio LIKE ? OR tp.location LIKE ? OR EXISTS (SELECT 1 FROM tutor_specializations ts INNER JOIN instruments i ON i.id = ts.instrument_id WHERE ts.tutor_profile_id = tp.id AND i.instrument_name LIKE ?))`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }
    if (instrumentId) {
      where += ` AND EXISTS (SELECT 1 FROM tutor_specializations ts WHERE ts.tutor_profile_id = tp.id AND ts.instrument_id = ?)`;
      params.push(Number(instrumentId));
    }
    if (maxPrice) {
      where += ` AND tp.hourly_rate <= ?`;
      params.push(Number(maxPrice));
    }
    if (minExperience) {
      where += ` AND tp.experience_years >= ?`;
      params.push(Number(minExperience));
    }
    if (areaId) {
      where += ` AND tp.area_id = ?`;
      params.push(Number(areaId));
    }
    if (format && format !== 'all') {
      where += ` AND (tp.teaching_format = ? OR tp.teaching_format = 'hybrid')`;
      params.push(format);
    }

    const [rows] = await pool.execute(
      `SELECT tp.id, tp.user_id AS userId, COALESCE(tp.display_name, u.full_name) AS name,
              COALESCE(tp.avatar_url, mp.profile_photo_url, u.avatar_url) AS avatar,
              COALESCE(mp.avatar_style, 'masculine') AS avatarStyle,
              tp.bio, tp.experience_years AS experienceYears, tp.teaching_format AS teachingFormat,
              tp.city_id AS cityId, c.city_name AS cityName, tp.area_id AS areaId, a.area_name AS areaName,
              COALESCE(tp.location, CONCAT(COALESCE(a.area_name, ''), IF(a.area_name IS NOT NULL, ', ', ''), c.city_name)) AS location,
              tp.hourly_rate AS pricePerSession, tp.curriculum,
              tp.average_rating AS rating, tp.review_count AS reviewCount
       FROM tutor_profiles tp
       INNER JOIN users u ON u.id = tp.user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       INNER JOIN cities c ON c.id = tp.city_id
       LEFT JOIN areas a ON a.id = tp.area_id
       ${where}
       ORDER BY tp.average_rating DESC, tp.review_count DESC, tp.id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    const enriched = await Promise.all(
      rows.map(async (r) => {
        const [specs] = await pool.execute(
          `SELECT ts.instrument_id AS instrumentId, i.instrument_name AS instrumentName, i.icon, ts.skill_level_taught AS skillLevelTaught
           FROM tutor_specializations ts INNER JOIN instruments i ON i.id = ts.instrument_id
           WHERE ts.tutor_profile_id = ?`,
          [r.id]
        );
        const [quals] = await pool.execute(
          `SELECT qualification_name AS name, institution, verification_status AS verificationStatus
           FROM tutor_qualifications WHERE tutor_profile_id = ?`,
          [r.id]
        );
        let curriculum = [];
        if (typeof r.curriculum === 'string') {
          try {
            curriculum = JSON.parse(r.curriculum);
          } catch {
            curriculum = [];
          }
        } else if (Array.isArray(r.curriculum)) {
          curriculum = r.curriculum;
        }
        return {
          ...r,
          id: Number(r.id),
          userId: Number(r.userId),
          cityId: Number(r.cityId),
          areaId: r.areaId ? Number(r.areaId) : null,
          experienceYears: Number(r.experienceYears),
          pricePerSession: Number(r.pricePerSession),
          rating: Number(r.rating || 0),
          reviewCount: Number(r.reviewCount || 0),
          curriculum,
          specializations: specs.map((s) => ({ ...s, instrumentId: Number(s.instrumentId) })),
          instrument: specs[0] ? `${specs[0].icon} ${specs[0].instrumentName}` : '🎵 Music Mentorship',
          category: specs[0]?.instrumentName || 'General',
          qualifications: quals,
        };
      })
    );

    return { items: enriched, total: enriched.length, cityComingSoon: false };
  },

  async getById(tutorProfileId) {
    const [rows] = await pool.execute(
      `SELECT tp.*, COALESCE(tp.display_name, u.full_name) AS name, u.username,
              COALESCE(tp.avatar_url, mp.profile_photo_url, u.avatar_url) AS avatar,
              COALESCE(mp.avatar_style, 'masculine') AS avatarStyle,
              c.city_name AS cityName, a.area_name AS areaName
       FROM tutor_profiles tp
       INNER JOIN users u ON u.id = tp.user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       INNER JOIN cities c ON c.id = tp.city_id
       LEFT JOIN areas a ON a.id = tp.area_id
       WHERE tp.id = ?
       LIMIT 1`,
      [tutorProfileId]
    );
    const tp = rows[0];
    if (!tp) return null;

    const [specs] = await pool.execute(
      `SELECT ts.id, ts.instrument_id AS instrumentId, i.instrument_name AS instrumentName, i.icon, ts.skill_level_taught AS skillLevelTaught
       FROM tutor_specializations ts INNER JOIN instruments i ON i.id = ts.instrument_id
       WHERE ts.tutor_profile_id = ?`,
      [tutorProfileId]
    );
    const [availability] = await pool.execute(
      `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
              TIME_FORMAT(start_time, '%H:%i') AS startTime,
              TIME_FORMAT(end_time, '%H:%i') AS endTime,
              slot_status AS slotStatus
       FROM tutor_availability
       WHERE tutor_profile_id = ? AND available_date >= CURDATE()
       ORDER BY available_date ASC, start_time ASC`,
      [tutorProfileId]
    );
    const [qualifications] = await pool.execute(
      `SELECT id, qualification_name AS qualificationName, institution, verification_status AS verificationStatus
       FROM tutor_qualifications WHERE tutor_profile_id = ?`,
      [tutorProfileId]
    );
    const [reviews] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.created_at AS createdAt,
              u.full_name AS reviewerName, u.username AS reviewerUsername
       FROM reviews r INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = 'tutor' AND r.target_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
      [tutorProfileId]
    );

    let curriculum = [];
    if (typeof tp.curriculum === 'string') {
      try {
        curriculum = JSON.parse(tp.curriculum);
      } catch {
        curriculum = [];
      }
    } else if (Array.isArray(tp.curriculum)) {
      curriculum = tp.curriculum;
    }

    return {
      id: Number(tp.id),
      userId: Number(tp.user_id),
      name: tp.name,
      username: tp.username,
      avatar: tp.avatar,
      avatarStyle: tp.avatarStyle,
      bio: tp.bio,
      experienceYears: Number(tp.experience_years),
      teachingFormat: tp.teaching_format,
      cityId: Number(tp.city_id),
      cityName: tp.cityName,
      areaId: tp.area_id ? Number(tp.area_id) : null,
      areaName: tp.areaName,
      location: tp.location || (tp.areaName ? `${tp.areaName}, ${tp.cityName}` : tp.cityName),
      pricePerSession: Number(tp.hourly_rate),
      bookingPolicy: tp.booking_policy || 'Free reschedule or full refund up to 12 hours before lesson start.',
      curriculum,
      rating: Number(tp.average_rating || 0),
      reviewCount: Number(tp.review_count || 0),
      approvalStatus: tp.approval_status,
      specializations: specs.map((s) => ({ ...s, id: Number(s.id), instrumentId: Number(s.instrumentId) })),
      instrument: specs[0] ? `${specs[0].icon} ${specs[0].instrumentName}` : '🎵 Music Mentorship',
      availability: availability.map((a) => ({ ...a, id: Number(a.id) })),
      qualifications: qualifications.map((q) => ({ ...q, id: Number(q.id) })),
      reviews: reviews.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
    };
  },

  async upsertProfile(userId, payload) {
    return withTransaction(async (conn) => {
      const activeCity = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug || 'pune', conn);

      await conn.execute(
        `INSERT INTO tutor_profiles
          (user_id, display_name, avatar_url, bio, experience_years, teaching_format, city_id, area_id, location, hourly_rate, booking_policy, curriculum, approval_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')
         ON DUPLICATE KEY UPDATE
           display_name = VALUES(display_name),
           avatar_url = COALESCE(VALUES(avatar_url), avatar_url),
           bio = VALUES(bio),
           experience_years = VALUES(experience_years),
           teaching_format = VALUES(teaching_format),
           city_id = VALUES(city_id),
           area_id = VALUES(area_id),
           location = VALUES(location),
           hourly_rate = VALUES(hourly_rate),
           booking_policy = VALUES(booking_policy),
           curriculum = VALUES(curriculum)`,
        [
          userId,
          payload.displayName || null,
          payload.avatarUrl || null,
          payload.bio,
          Number(payload.experienceYears || 1),
          payload.teachingFormat || 'hybrid',
          activeCity.id,
          payload.areaId ? Number(payload.areaId) : null,
          payload.location || `${activeCity.name}`,
          Number(payload.hourlyRate),
          payload.bookingPolicy || 'Free reschedule or full refund up to 12 hours before lesson start.',
          Array.isArray(payload.curriculum) ? JSON.stringify(payload.curriculum) : null,
        ]
      );

      const [[tp]] = await conn.execute(`SELECT id FROM tutor_profiles WHERE user_id = ? LIMIT 1`, [userId]);
      const tpId = tp.id;

      if (Array.isArray(payload.specializations)) {
        await conn.execute(`DELETE FROM tutor_specializations WHERE tutor_profile_id = ?`, [tpId]);
        for (const spec of payload.specializations) {
          if (!spec?.instrumentId) continue;
          await conn.execute(
            `INSERT INTO tutor_specializations (tutor_profile_id, instrument_id, skill_level_taught)
             VALUES (?, ?, ?)`,
            [tpId, Number(spec.instrumentId), spec.skillLevelTaught || 'All Levels']
          );
        }
      }

      if (Array.isArray(payload.qualifications)) {
        await conn.execute(`DELETE FROM tutor_qualifications WHERE tutor_profile_id = ?`, [tpId]);
        for (const q of payload.qualifications) {
          if (!q?.qualificationName) continue;
          await conn.execute(
            `INSERT INTO tutor_qualifications (tutor_profile_id, qualification_name, institution, verification_status)
             VALUES (?, ?, ?, 'unverified')`,
            [tpId, q.qualificationName, q.institution || null]
          );
        }
      }

      if (Array.isArray(payload.availability)) {
        for (const slot of payload.availability) {
          if (!slot.availableDate || !slot.startTime || !slot.endTime) continue;
          await conn.execute(
            `INSERT IGNORE INTO tutor_availability (tutor_profile_id, available_date, start_time, end_time, slot_status)
             VALUES (?, ?, ?, ?, 'available')`,
            [tpId, slot.availableDate, slot.startTime, slot.endTime]
          );
        }
      }

      const [[roleRow]] = await conn.execute(`SELECT id FROM roles WHERE role_name = 'tutor' LIMIT 1`);
      if (roleRow) {
        await conn.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [userId, roleRow.id]);
      }

      return Number(tpId);
    });
  },

  async addAvailability(tutorProfileId, userId, slots) {
    const [[tp]] = await pool.execute(`SELECT id, user_id FROM tutor_profiles WHERE id = ? LIMIT 1`, [tutorProfileId]);
    if (!tp) throw new ApiError(404, 'Tutor profile not found', 'TUTOR_NOT_FOUND');
    if (Number(tp.user_id) !== Number(userId)) {
      throw new ApiError(403, 'Only the tutor can manage their availability', 'FORBIDDEN');
    }

    for (const s of slots) {
      if (!s.availableDate || !s.startTime || !s.endTime) continue;
      if (timeToMinutes(s.endTime) <= timeToMinutes(s.startTime)) {
        throw new ApiError(400, 'End time must be after start time', 'VALIDATION_ERROR');
      }
      await pool.execute(
        `INSERT INTO tutor_availability (tutor_profile_id, available_date, start_time, end_time, slot_status)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE slot_status = VALUES(slot_status)`,
        [tutorProfileId, s.availableDate, s.startTime, s.endTime, s.slotStatus || 'available']
      );
    }

    const [rows] = await pool.execute(
      `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
              TIME_FORMAT(start_time, '%H:%i') AS startTime,
              TIME_FORMAT(end_time, '%H:%i') AS endTime,
              slot_status AS slotStatus
       FROM tutor_availability
       WHERE tutor_profile_id = ? AND available_date >= CURDATE()
       ORDER BY available_date ASC, start_time ASC`,
      [tutorProfileId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  },

  async createBooking({ tutorProfileId, studentUserId, availabilityId = null, bookingDate, startTime, endTime, teachingFormat = 'in_person', notes = '' }) {
    return withTransaction(async (conn) => {
      const [[tp]] = await conn.execute(
        `SELECT tp.*, c.is_active, COALESCE(tp.display_name, u.full_name) AS tutorName
         FROM tutor_profiles tp
         INNER JOIN users u ON u.id = tp.user_id
         INNER JOIN cities c ON c.id = tp.city_id
         WHERE tp.id = ? LIMIT 1`,
        [tutorProfileId]
      );
      if (!tp || tp.approval_status !== 'approved') {
        throw new ApiError(404, 'Tutor not found or unavailable', 'TUTOR_NOT_FOUND');
      }
      if (!tp.is_active) {
        throw new ApiError(403, 'Tutor bookings are currently available only in Pune.', 'CITY_NOT_OPERATIONAL');
      }
      if (Number(tp.user_id) === Number(studentUserId)) {
        throw new ApiError(400, 'You cannot book a lesson with yourself', 'SELF_BOOKING_NOT_ALLOWED');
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
           FROM tutor_availability
           WHERE id = ? AND tutor_profile_id = ?
           FOR UPDATE`,
          [availabilityId, tutorProfileId]
        );
        if (!slot) throw new ApiError(404, 'Tutor slot not found', 'SLOT_NOT_FOUND');
        if (slot.slot_status !== 'available') {
          throw new ApiError(409, 'This tutor slot is already booked or blocked', 'SLOT_UNAVAILABLE');
        }
        resolvedDate = slot.availableDate;
        resolvedStart = slot.startTime;
        resolvedEnd = slot.endTime;

        await conn.execute(`UPDATE tutor_availability SET slot_status = 'booked' WHERE id = ?`, [availabilityId]);
      }

      if (!resolvedDate || !resolvedStart || !resolvedEnd) {
        throw new ApiError(400, 'Lesson date, start time, and end time are required', 'VALIDATION_ERROR');
      }

      const durationMins = timeToMinutes(resolvedEnd) - timeToMinutes(resolvedStart);
      if (durationMins <= 0) {
        throw new ApiError(400, 'End time must be after start time', 'VALIDATION_ERROR');
      }

      // Prevent overlapping tutor bookings
      const [conflicts] = await conn.execute(
        `SELECT id FROM tutor_bookings
         WHERE tutor_profile_id = ? AND booking_date = ?
           AND booking_status IN ('pending_payment', 'confirmed', 'rescheduled')
           AND start_time < ? AND end_time > ?
         FOR UPDATE`,
        [tutorProfileId, resolvedDate, resolvedEnd, resolvedStart]
      );
      if (conflicts.length > 0) {
        throw new ApiError(409, 'This time overlaps with an existing tutor lesson booking', 'BOOKING_CONFLICT');
      }

      // Prevent student from double-booking themselves at same time
      const [studentConflicts] = await conn.execute(
        `SELECT id FROM tutor_bookings
         WHERE student_user_id = ? AND booking_date = ?
           AND booking_status IN ('pending_payment', 'confirmed', 'rescheduled')
           AND start_time < ? AND end_time > ?
         FOR UPDATE`,
        [studentUserId, resolvedDate, resolvedEnd, resolvedStart]
      );
      if (studentConflicts.length > 0) {
        throw new ApiError(409, 'You already have another lesson booked at this time', 'STUDENT_BOOKING_CONFLICT');
      }

      const amount = Number(((Number(tp.hourly_rate) / 60) * durationMins).toFixed(2));
      const initialStatus = amount > 0 ? 'pending_payment' : 'confirmed';

      const [res] = await conn.execute(
        `INSERT INTO tutor_bookings
          (tutor_profile_id, student_user_id, availability_id, teaching_format, booking_date, start_time, end_time, amount, booking_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [tutorProfileId, studentUserId, availabilityId, teachingFormat, resolvedDate, resolvedStart, resolvedEnd, amount, initialStatus, notes || null]
      );

      if (initialStatus === 'confirmed') {
        await notificationService.notify(
          {
            userId: studentUserId,
            type: 'tutor_booking_confirmed',
            title: `Lesson Confirmed with ${tp.tutorName}`,
            message: `Your lesson on ${resolvedDate} (${resolvedStart} - ${resolvedEnd}) is confirmed.`,
            relatedEntityType: 'tutor_booking',
            relatedEntityId: res.insertId,
            sendEmail: true,
          },
          conn
        );
      }

      return {
        id: Number(res.insertId),
        tutorProfileId: Number(tutorProfileId),
        tutorName: tp.tutorName,
        bookingDate: resolvedDate,
        startTime: resolvedStart,
        endTime: resolvedEnd,
        amount,
        bookingStatus: initialStatus,
      };
    });
  },

  async cancelBooking(bookingId, actorUserId) {
    return withTransaction(async (conn) => {
      const [[bk]] = await conn.execute(
        `SELECT tb.*, tp.user_id AS tutor_user_id, COALESCE(tp.display_name, u.full_name) AS tutorName
         FROM tutor_bookings tb
         INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id
         INNER JOIN users u ON u.id = tp.user_id
         WHERE tb.id = ? FOR UPDATE`,
        [bookingId]
      );
      if (!bk) throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.student_user_id) !== Number(actorUserId) && Number(bk.tutor_user_id) !== Number(actorUserId)) {
        throw new ApiError(403, 'Not authorized to cancel this booking', 'FORBIDDEN');
      }
      if (bk.booking_status === 'cancelled' || bk.booking_status === 'completed') {
        throw new ApiError(400, `Cannot cancel a ${bk.booking_status} booking`, 'INVALID_STATUS');
      }

      await conn.execute(`UPDATE tutor_bookings SET booking_status = 'cancelled' WHERE id = ?`, [bookingId]);
      if (bk.availability_id) {
        await conn.execute(`UPDATE tutor_availability SET slot_status = 'available' WHERE id = ?`, [bk.availability_id]);
      }

      return { id: Number(bookingId), bookingStatus: 'cancelled' };
    });
  },

  async rescheduleBooking(bookingId, studentUserId, { availabilityId, bookingDate, startTime, endTime }) {
    return withTransaction(async (conn) => {
      const [[bk]] = await conn.execute(`SELECT * FROM tutor_bookings WHERE id = ? FOR UPDATE`, [bookingId]);
      if (!bk) throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.student_user_id) !== Number(studentUserId)) {
        throw new ApiError(403, 'Only the student can reschedule this lesson', 'FORBIDDEN');
      }
      if (!['confirmed', 'pending_payment', 'rescheduled'].includes(bk.booking_status)) {
        throw new ApiError(400, 'Cannot reschedule a cancelled or completed booking', 'INVALID_STATUS');
      }

      let newDate = bookingDate;
      let newStart = startTime;
      let newEnd = endTime;
      let newAvailId = availabilityId || null;

      if (newAvailId) {
        const [[slot]] = await conn.execute(
          `SELECT id, DATE_FORMAT(available_date, '%Y-%m-%d') AS availableDate,
                  TIME_FORMAT(start_time, '%H:%i') AS startTime,
                  TIME_FORMAT(end_time, '%H:%i') AS endTime,
                  slot_status
           FROM tutor_availability WHERE id = ? AND tutor_profile_id = ? FOR UPDATE`,
          [newAvailId, bk.tutor_profile_id]
        );
        if (!slot || slot.slot_status !== 'available') {
          throw new ApiError(409, 'Requested reschedule slot is unavailable', 'SLOT_UNAVAILABLE');
        }
        newDate = slot.availableDate;
        newStart = slot.startTime;
        newEnd = slot.endTime;
        await conn.execute(`UPDATE tutor_availability SET slot_status = 'booked' WHERE id = ?`, [newAvailId]);
      }

      if (bk.availability_id) {
        await conn.execute(`UPDATE tutor_availability SET slot_status = 'available' WHERE id = ?`, [bk.availability_id]);
      }

      const [conflicts] = await conn.execute(
        `SELECT id FROM tutor_bookings
         WHERE tutor_profile_id = ? AND id != ? AND booking_date = ?
           AND booking_status IN ('pending_payment', 'confirmed', 'rescheduled')
           AND start_time < ? AND end_time > ?
         FOR UPDATE`,
        [bk.tutor_profile_id, bookingId, newDate, newEnd, newStart]
      );
      if (conflicts.length > 0) {
        throw new ApiError(409, 'Requested reschedule time overlaps with another booking', 'BOOKING_CONFLICT');
      }

      await conn.execute(
        `UPDATE tutor_bookings
         SET availability_id = ?, booking_date = ?, start_time = ?, end_time = ?,
             booking_status = CASE WHEN booking_status = 'confirmed' THEN 'rescheduled' ELSE booking_status END
         WHERE id = ?`,
        [newAvailId, newDate, newStart, newEnd, bookingId]
      );

      return { id: Number(bookingId), bookingDate: newDate, startTime: newStart, endTime: newEnd };
    });
  },

  async completeBooking(bookingId, tutorUserId) {
    const [[bk]] = await pool.execute(
      `SELECT tb.*, tp.user_id AS tutor_user_id FROM tutor_bookings tb INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id WHERE tb.id = ? LIMIT 1`,
      [bookingId]
    );
    if (!bk) throw new ApiError(404, 'Booking not found', 'BOOKING_NOT_FOUND');
    if (Number(bk.tutor_user_id) !== Number(tutorUserId)) {
      throw new ApiError(403, 'Only the tutor can mark lesson completed', 'FORBIDDEN');
    }
    if (!['confirmed', 'rescheduled'].includes(bk.booking_status)) {
      throw new ApiError(400, 'Only confirmed lessons can be marked completed', 'INVALID_STATUS');
    }
    await pool.execute(`UPDATE tutor_bookings SET booking_status = 'completed' WHERE id = ?`, [bookingId]);
    return { id: Number(bookingId), bookingStatus: 'completed' };
  },

  async listMyBookings(userId) {
    const [rows] = await pool.execute(
      `SELECT tb.id, tb.tutor_profile_id AS tutorProfileId,
              COALESCE(tp.display_name, tu.full_name) AS tutorName,
              DATE_FORMAT(tb.booking_date, '%Y-%m-%d') AS bookingDate,
              TIME_FORMAT(tb.start_time, '%H:%i') AS startTime,
              TIME_FORMAT(tb.end_time, '%H:%i') AS endTime,
              tb.teaching_format AS teachingFormat, tb.amount, tb.booking_status AS bookingStatus
       FROM tutor_bookings tb
       INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id
       INNER JOIN users tu ON tu.id = tp.user_id
       WHERE tb.student_user_id = ?
       ORDER BY tb.booking_date DESC, tb.start_time DESC`,
      [userId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id), tutorProfileId: Number(r.tutorProfileId), amount: Number(r.amount) }));
  },
};
