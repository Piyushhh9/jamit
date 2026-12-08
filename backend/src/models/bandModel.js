import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

export const bandModel = {
  async list({ search = '', genreId = null, areaId = null, city = 'pune', page = 1, limit = 20 }) {
    if (city && city !== 'pune') {
      const cityRow = await referenceModel.getCityByIdOrSlug(city);
      if (cityRow && !cityRow.is_active) {
        return { items: [], total: 0, cityComingSoon: true, cityName: cityRow.name };
      }
    }

    const pageSize = Math.min(50, Math.max(1, Number(limit)));
    const offset = (Math.max(1, Number(page)) - 1) * pageSize;

    let where = `WHERE b.band_status = 'active' AND c.is_active = 1`;
    const params = [];

    if (search) {
      where += ` AND (b.band_name LIKE ? OR b.description LIKE ? OR b.tagline LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (genreId) {
      where += ` AND b.genre_id = ?`;
      params.push(Number(genreId));
    }
    if (areaId) {
      where += ` AND b.area_id = ?`;
      params.push(Number(areaId));
    }

    // IMPORTANT: Never select private contact_email_private / contact_phone_private in public list
    const [rows] = await pool.execute(
      `SELECT b.id, b.owner_user_id AS ownerUserId, b.band_name AS name, b.tagline, b.description,
              b.genre_id AS genreId, g.genre_name AS genre,
              b.city_id AS cityId, c.city_name AS cityName, b.area_id AS areaId, a.area_name AS areaName,
              b.logo_url AS image, b.price_per_event AS pricePerEvent, b.events_played AS eventsPlayed,
              b.availability_notes AS availability, b.contact_preferences AS contactPreferences,
              b.average_rating AS rating, b.review_count AS reviewCount,
              (SELECT COUNT(*) FROM band_members bm WHERE bm.band_id = b.id) AS membersCount
       FROM bands b
       INNER JOIN genres g ON g.id = b.genre_id
       INNER JOIN cities c ON c.id = b.city_id
       LEFT JOIN areas a ON a.id = b.area_id
       ${where}
       ORDER BY b.average_rating DESC, b.events_played DESC, b.id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        id: Number(r.id),
        ownerUserId: Number(r.ownerUserId),
        genreId: Number(r.genreId),
        cityId: Number(r.cityId),
        areaId: r.areaId ? Number(r.areaId) : null,
        pricePerEvent: Number(r.pricePerEvent || 0),
        eventsPlayed: Number(r.eventsPlayed || 0),
        rating: Number(r.rating || 0),
        reviewCount: Number(r.reviewCount || 0),
        members: Number(r.membersCount || 0),
        location: r.areaName ? `${r.areaName}, ${r.cityName}` : r.cityName,
        genres: [r.genre],
      })),
      total: rows.length,
      cityComingSoon: false,
    };
  },

  async getById(bandId, viewerUserId = null) {
    // Select ONLY non-private fields first
    const [rows] = await pool.execute(
      `SELECT b.id, b.owner_user_id AS ownerUserId, b.band_name AS name, b.tagline, b.description,
              b.genre_id AS genreId, g.genre_name AS genre,
              b.city_id AS cityId, c.city_name AS cityName, b.area_id AS areaId, a.area_name AS areaName,
              b.logo_url AS image, b.price_per_event AS pricePerEvent, b.events_played AS eventsPlayed,
              b.performance_experience AS performanceExperience, b.social_links AS socialLinks,
              b.availability_notes AS availability, b.contact_preferences AS contactPreferences,
              b.average_rating AS rating, b.review_count AS reviewCount, b.band_status AS bandStatus
       FROM bands b
       INNER JOIN genres g ON g.id = b.genre_id
       INNER JOIN cities c ON c.id = b.city_id
       LEFT JOIN areas a ON a.id = b.area_id
       WHERE b.id = ?
       LIMIT 1`,
      [bandId]
    );
    const band = rows[0];
    if (!band) return null;

    const [members] = await pool.execute(
      `SELECT bm.id, bm.user_id AS userId, bm.member_name AS memberName, bm.member_role AS memberRole,
              i.instrument_name AS instrumentName
       FROM band_members bm
       LEFT JOIN instruments i ON i.id = bm.instrument_id
       WHERE bm.band_id = ?`,
      [bandId]
    );
    const [media] = await pool.execute(
      `SELECT id, media_type AS mediaType, media_url AS mediaUrl, title
       FROM band_media WHERE band_id = ?`,
      [bandId]
    );
    const [reviews] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.created_at AS createdAt,
              u.full_name AS reviewerName, u.username AS reviewerUsername
       FROM reviews r INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = 'band' AND r.target_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
      [bandId]
    );

    // Privacy check: reveal private contact info ONLY to band owner or an explicitly approved requester
    let contactAuthorized = false;
    let myContactRequest = null;
    if (viewerUserId) {
      if (Number(viewerUserId) === Number(band.ownerUserId)) {
        contactAuthorized = true;
      } else {
        const [reqRows] = await pool.execute(
          `SELECT id, request_status AS requestStatus, created_at AS createdAt, reviewed_at AS reviewedAt
           FROM band_contact_requests
           WHERE band_id = ? AND requester_user_id = ?
           ORDER BY id DESC LIMIT 1`,
          [bandId, viewerUserId]
        );
        if (reqRows[0]) {
          myContactRequest = { ...reqRows[0], id: Number(reqRows[0].id) };
          if (reqRows[0].requestStatus === 'approved') {
            contactAuthorized = true;
          }
        }
      }
    }

    let privateContact = null;
    if (contactAuthorized) {
      const [[priv]] = await pool.execute(
        `SELECT contact_email_private AS email, contact_phone_private AS phone
         FROM bands WHERE id = ? LIMIT 1`,
        [bandId]
      );
      privateContact = priv || null;
    }

    let socialLinks = [];
    if (typeof band.socialLinks === 'string') {
      try {
        socialLinks = JSON.parse(band.socialLinks);
      } catch {
        socialLinks = [];
      }
    } else if (Array.isArray(band.socialLinks)) {
      socialLinks = band.socialLinks;
    }

    return {
      ...band,
      id: Number(band.id),
      ownerUserId: Number(band.ownerUserId),
      genreId: Number(band.genreId),
      cityId: Number(band.cityId),
      areaId: band.areaId ? Number(band.areaId) : null,
      pricePerEvent: Number(band.pricePerEvent || 0),
      eventsPlayed: Number(band.eventsPlayed || 0),
      rating: Number(band.rating || 0),
      reviewCount: Number(band.reviewCount || 0),
      location: band.areaName ? `${band.areaName}, ${band.cityName}` : band.cityName,
      genres: [band.genre],
      socialLinks,
      membersList: members.map((m) => ({ ...m, id: Number(m.id), userId: m.userId ? Number(m.userId) : null })),
      members: members.length,
      media: media.map((m) => ({ ...m, id: Number(m.id) })),
      reviews: reviews.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
      contactAuthorized,
      myContactRequest,
      privateContact,
    };
  },

  async create(ownerUserId, payload) {
    return withTransaction(async (conn) => {
      const activeCity = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug || 'pune', conn);

      const [res] = await conn.execute(
        `INSERT INTO bands
          (owner_user_id, band_name, tagline, description, genre_id, city_id, area_id, logo_url,
           price_per_event, events_played, performance_experience, social_links, availability_notes,
           contact_preferences, contact_email_private, contact_phone_private, band_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          ownerUserId,
          payload.bandName.trim(),
          payload.tagline || null,
          payload.description.trim(),
          Number(payload.genreId),
          activeCity.id,
          payload.areaId ? Number(payload.areaId) : null,
          payload.logoUrl || null,
          Number(payload.pricePerEvent || 0),
          Number(payload.eventsPlayed || 0),
          payload.performanceExperience || null,
          Array.isArray(payload.socialLinks) ? JSON.stringify(payload.socialLinks) : null,
          payload.availabilityNotes || null,
          payload.contactPreferences || 'Contact details shared after request approval',
          payload.contactEmailPrivate || null,
          payload.contactPhonePrivate || null,
        ]
      );
      const bandId = res.insertId;

      if (Array.isArray(payload.members)) {
        for (const m of payload.members) {
          if (!m?.memberName) continue;
          await conn.execute(
            `INSERT INTO band_members (band_id, user_id, member_name, member_role, instrument_id)
             VALUES (?, ?, ?, ?, ?)`,
            [bandId, m.userId ? Number(m.userId) : null, m.memberName.trim(), m.memberRole || 'Member', m.instrumentId ? Number(m.instrumentId) : null]
          );
        }
      }

      if (Array.isArray(payload.media)) {
        for (const med of payload.media) {
          if (!med?.mediaUrl) continue;
          await conn.execute(
            `INSERT INTO band_media (band_id, media_type, media_url, title) VALUES (?, ?, ?, ?)`,
            [bandId, med.mediaType || 'video', med.mediaUrl, med.title || null]
          );
        }
      }

      const [[roleRow]] = await conn.execute(`SELECT id FROM roles WHERE role_name = 'band_manager' LIMIT 1`);
      if (roleRow) {
        await conn.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [ownerUserId, roleRow.id]);
      }

      return Number(bandId);
    });
  },

  async sendContactRequest({ bandId, requesterUserId, eventType = '', eventDate = null, message }) {
    return withTransaction(async (conn) => {
      const [[band]] = await conn.execute(
        `SELECT id, owner_user_id, band_name FROM bands WHERE id = ? AND band_status = 'active' LIMIT 1`,
        [bandId]
      );
      if (!band) throw new ApiError(404, 'Band not found', 'BAND_NOT_FOUND');
      if (Number(band.owner_user_id) === Number(requesterUserId)) {
        throw new ApiError(400, 'Cannot send contact request to your own band', 'SELF_REQUEST');
      }

      const [[existing]] = await conn.execute(
        `SELECT id, request_status FROM band_contact_requests
         WHERE band_id = ? AND requester_user_id = ? AND request_status = 'pending' LIMIT 1`,
        [bandId, requesterUserId]
      );
      if (existing) {
        throw new ApiError(409, 'You already have a pending contact request with this band', 'DUPLICATE_REQUEST');
      }

      const [res] = await conn.execute(
        `INSERT INTO band_contact_requests (band_id, requester_user_id, event_type, event_date, message, request_status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [bandId, requesterUserId, eventType || null, eventDate || null, message.trim()]
      );

      await notificationService.notify(
        {
          userId: band.owner_user_id,
          type: 'band_contact_request',
          title: `Contact Request for ${band.band_name}`,
          message: 'A user requested your band contact information for an upcoming event.',
          relatedEntityType: 'band',
          relatedEntityId: bandId,
          sendEmail: true,
        },
        conn
      );

      return { id: Number(res.insertId), requestStatus: 'pending' };
    });
  },

  async listContactRequests(bandId, ownerUserId) {
    const [[band]] = await pool.execute(`SELECT owner_user_id FROM bands WHERE id = ? LIMIT 1`, [bandId]);
    if (!band) throw new ApiError(404, 'Band not found', 'BAND_NOT_FOUND');
    if (Number(band.owner_user_id) !== Number(ownerUserId)) {
      throw new ApiError(403, 'Only the band owner can view contact requests', 'FORBIDDEN');
    }

    const [rows] = await pool.execute(
      `SELECT bcr.id, bcr.requester_user_id AS requesterUserId, bcr.event_type AS eventType,
              DATE_FORMAT(bcr.event_date, '%Y-%m-%d') AS eventDate, bcr.message,
              bcr.request_status AS requestStatus, bcr.created_at AS createdAt,
              u.full_name AS requesterName, u.username AS requesterUsername
       FROM band_contact_requests bcr
       INNER JOIN users u ON u.id = bcr.requester_user_id
       WHERE bcr.band_id = ?
       ORDER BY FIELD(bcr.request_status, 'pending', 'approved', 'rejected'), bcr.created_at DESC`,
      [bandId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id), requesterUserId: Number(r.requesterUserId) }));
  },

  async reviewContactRequest({ bandId, requestId, reviewerUserId, decision }) {
    if (!['approve', 'reject'].includes(decision)) {
      throw new ApiError(400, 'Decision must be approve or reject', 'VALIDATION_ERROR');
    }

    return withTransaction(async (conn) => {
      const [[band]] = await conn.execute(`SELECT id, owner_user_id, band_name FROM bands WHERE id = ? LIMIT 1`, [bandId]);
      if (!band) throw new ApiError(404, 'Band not found', 'BAND_NOT_FOUND');
      if (Number(band.owner_user_id) !== Number(reviewerUserId)) {
        throw new ApiError(403, 'Only the band owner can review contact requests', 'FORBIDDEN');
      }

      const [[reqRow]] = await conn.execute(
        `SELECT * FROM band_contact_requests WHERE id = ? AND band_id = ? FOR UPDATE`,
        [requestId, bandId]
      );
      if (!reqRow) throw new ApiError(404, 'Contact request not found', 'REQUEST_NOT_FOUND');

      const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
      await conn.execute(
        `UPDATE band_contact_requests SET request_status = ?, reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ? WHERE id = ?`,
        [nextStatus, reviewerUserId, requestId]
      );

      await notificationService.notify(
        {
          userId: reqRow.requester_user_id,
          type: decision === 'approve' ? 'band_contact_approved' : 'band_contact_rejected',
          title: `${band.band_name} ${decision === 'approve' ? 'Approved' : 'Declined'} Your Request`,
          message:
            decision === 'approve'
              ? `You can now view ${band.band_name}'s private booking contact details on their band page.`
              : `${band.band_name} declined your contact request.`,
          relatedEntityType: 'band',
          relatedEntityId: bandId,
          sendEmail: true,
        },
        conn
      );

      return { id: Number(requestId), requestStatus: nextStatus };
    });
  },
};
