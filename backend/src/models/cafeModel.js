import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

export const cafeModel = {
  async listGigs({ search = '', areaId = null, genreId = null, city = 'pune', page = 1, limit = 20 }) {
    if (city && city !== 'pune') {
      const cityRow = await referenceModel.getCityByIdOrSlug(city);
      if (cityRow && !cityRow.is_active) {
        return { items: [], total: 0, cityComingSoon: true, cityName: cityRow.name };
      }
    }

    const pageSize = Math.min(50, Math.max(1, Number(limit)));
    const offset = (Math.max(1, Number(page)) - 1) * pageSize;

    let where = `WHERE cf.status = 'active' AND c.is_active = 1 AND cg.event_status IN ('scheduled', 'ongoing')`;
    const params = [];

    if (search) {
      where += ` AND (cf.name LIKE ? OR cg.event_name LIKE ? OR COALESCE(b.band_name, cg.performer_name) LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (areaId) {
      where += ` AND cf.area_id = ?`;
      params.push(Number(areaId));
    }
    if (genreId) {
      where += ` AND cg.genre_id = ?`;
      params.push(Number(genreId));
    }

    const [rows] = await pool.execute(
      `SELECT cg.id AS gigId, cg.cafe_id AS cafeId, cf.name, cf.address, cf.vibe, cf.cuisine,
              cf.average_rating AS rating, cf.review_count AS reviewCount,
              c.city_name AS cityName, a.area_name AS areaName,
              cg.event_name AS eventTitle, cg.description AS eventDescription,
              COALESCE(b.band_name, cg.performer_name, 'Live Artist') AS performer,
              g.genre_name AS genre,
              DATE_FORMAT(cg.event_date, '%Y-%m-%d') AS eventDate,
              TIME_FORMAT(cg.start_time, '%H:%i') AS startTime,
              TIME_FORMAT(cg.end_time, '%H:%i') AS endTime,
              cg.cover_charge AS coverCharge, cg.special_offer AS specialOffer,
              (SELECT cm.media_url FROM cafe_media cm WHERE cm.cafe_id = cf.id ORDER BY cm.is_primary DESC, cm.id ASC LIMIT 1) AS image,
              (SELECT COUNT(*) FROM cafe_tables ct WHERE ct.cafe_id = cf.id AND ct.status = 'active'
                 AND NOT EXISTS (
                   SELECT 1 FROM cafe_table_bookings ctb
                   WHERE ctb.cafe_gig_id = cg.id AND ctb.cafe_table_id = ct.id
                     AND ctb.booking_status IN ('pending_payment', 'confirmed')
                 )
              ) AS availableTablesCount
       FROM cafe_gigs cg
       INNER JOIN cafes cf ON cf.id = cg.cafe_id
       INNER JOIN cities c ON c.id = cf.city_id
       LEFT JOIN areas a ON a.id = cf.area_id
       LEFT JOIN bands b ON b.id = cg.band_id
       LEFT JOIN genres g ON g.id = cg.genre_id
       ${where}
       ORDER BY cg.event_date ASC, cg.start_time ASC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        id: Number(r.gigId),
        gigId: Number(r.gigId),
        cafeId: Number(r.cafeId),
        rating: Number(r.rating || 0),
        reviewCount: Number(r.reviewCount || 0),
        coverCharge: Number(r.coverCharge || 0),
        availableTablesCount: Number(r.availableTablesCount || 0),
        location: r.areaName ? `${r.areaName}, ${r.cityName}` : r.address,
        time: `${r.eventDate} • ${r.startTime}`,
        price: Number(r.coverCharge || 0) > 0 ? `₹${Number(r.coverCharge)} / table` : 'Free Entry',
      })),
      total: rows.length,
      cityComingSoon: false,
    };
  },

  async getGigDetails(gigId) {
    const [rows] = await pool.execute(
      `SELECT cg.id AS gigId, cg.cafe_id AS cafeId, cg.band_id AS bandId,
              cg.event_name AS eventTitle, cg.description AS eventDescription,
              COALESCE(b.band_name, cg.performer_name, 'Live Artist') AS performer,
              g.genre_name AS genre,
              DATE_FORMAT(cg.event_date, '%Y-%m-%d') AS eventDate,
              TIME_FORMAT(cg.start_time, '%H:%i') AS startTime,
              TIME_FORMAT(cg.end_time, '%H:%i') AS endTime,
              cg.cover_charge AS coverCharge, cg.special_offer AS specialOffer,
              cg.booking_rules AS bookingRules, cg.event_status AS eventStatus,
              cf.owner_user_id AS ownerUserId, cf.name, cf.description AS cafeDescription,
              cf.address, cf.facilities, cf.cuisine, cf.vibe, cf.contact_details AS contactDetails,
              cf.booking_policy AS bookingPolicy, cf.average_rating AS rating, cf.review_count AS reviewCount,
              c.city_name AS cityName, a.area_name AS areaName
       FROM cafe_gigs cg
       INNER JOIN cafes cf ON cf.id = cg.cafe_id
       INNER JOIN cities c ON c.id = cf.city_id
       LEFT JOIN areas a ON a.id = cf.area_id
       LEFT JOIN bands b ON b.id = cg.band_id
       LEFT JOIN genres g ON g.id = cg.genre_id
       WHERE cg.id = ?
       LIMIT 1`,
      [gigId]
    );
    const gig = rows[0];
    if (!gig) return null;

    const [media] = await pool.execute(
      `SELECT id, media_url AS mediaUrl, media_type AS mediaType, is_primary AS isPrimary
       FROM cafe_media WHERE cafe_id = ? ORDER BY is_primary DESC, id ASC`,
      [gig.cafeId]
    );

    const [tables] = await pool.execute(
      `SELECT ct.id, ct.table_name AS tableName, ct.seating_capacity AS seatingCapacity, ct.status,
              EXISTS (
                SELECT 1 FROM cafe_table_bookings ctb
                WHERE ctb.cafe_gig_id = ? AND ctb.cafe_table_id = ct.id
                  AND ctb.booking_status IN ('pending_payment', 'confirmed')
              ) AS isBooked
       FROM cafe_tables ct
       WHERE ct.cafe_id = ? AND ct.status = 'active'
       ORDER BY ct.seating_capacity ASC, ct.table_name ASC`,
      [gigId, gig.cafeId]
    );

    const [reviews] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.created_at AS createdAt,
              u.full_name AS reviewerName, u.username AS reviewerUsername
       FROM reviews r INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = 'cafe' AND r.target_id = ?
       ORDER BY r.created_at DESC LIMIT 20`,
      [gig.cafeId]
    );

    let facilities = [];
    if (typeof gig.facilities === 'string') {
      try {
        facilities = JSON.parse(gig.facilities);
      } catch {
        facilities = [];
      }
    } else if (Array.isArray(gig.facilities)) {
      facilities = gig.facilities;
    }

    return {
      ...gig,
      id: Number(gig.gigId),
      gigId: Number(gig.gigId),
      cafeId: Number(gig.cafeId),
      bandId: gig.bandId ? Number(gig.bandId) : null,
      ownerUserId: Number(gig.ownerUserId),
      coverCharge: Number(gig.coverCharge || 0),
      rating: Number(gig.rating || 0),
      reviewCount: Number(gig.reviewCount || 0),
      facilities,
      location: gig.areaName ? `${gig.areaName}, ${gig.cityName}` : gig.address,
      image: media[0]?.mediaUrl || null,
      media: media.map((m) => ({ ...m, id: Number(m.id), isPrimary: Boolean(m.isPrimary) })),
      tables: tables.map((t) => ({
        ...t,
        id: Number(t.id),
        seatingCapacity: Number(t.seatingCapacity),
        isAvailable: !Boolean(t.isBooked),
      })),
      reviews: reviews.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
    };
  },

  async createCafe(ownerUserId, payload) {
    return withTransaction(async (conn) => {
      const activeCity = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug || 'pune', conn);

      const [res] = await conn.execute(
        `INSERT INTO cafes
          (owner_user_id, name, description, address, city_id, area_id, facilities, cuisine, vibe, contact_details, booking_policy, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
        [
          ownerUserId,
          payload.name.trim(),
          payload.description || null,
          payload.address.trim(),
          activeCity.id,
          payload.areaId ? Number(payload.areaId) : null,
          Array.isArray(payload.facilities) ? JSON.stringify(payload.facilities) : null,
          payload.cuisine || null,
          payload.vibe || null,
          payload.contactDetails || null,
          payload.bookingPolicy || 'Full refund up to 6 hours before event start.',
        ]
      );
      const cafeId = res.insertId;

      if (Array.isArray(payload.media)) {
        for (let i = 0; i < payload.media.length; i++) {
          const m = payload.media[i];
          const url = typeof m === 'string' ? m : m.mediaUrl;
          if (!url) continue;
          await conn.execute(
            `INSERT INTO cafe_media (cafe_id, media_url, media_type, is_primary) VALUES (?, ?, 'image', ?)`,
            [cafeId, url, i === 0 ? 1 : 0]
          );
        }
      }

      const tables = Array.isArray(payload.tables) && payload.tables.length > 0
        ? payload.tables
        : [
            { tableName: 'Table 1 (Duo)', seatingCapacity: 2 },
            { tableName: 'Table 2 (Quartet)', seatingCapacity: 4 },
            { tableName: 'Table 3 (Group)', seatingCapacity: 6 },
          ];
      for (const t of tables) {
        await conn.execute(
          `INSERT INTO cafe_tables (cafe_id, table_name, seating_capacity, status) VALUES (?, ?, ?, 'active')`,
          [cafeId, t.tableName, Math.max(1, Number(t.seatingCapacity || 2))]
        );
      }

      const [[roleRow]] = await conn.execute(`SELECT id FROM roles WHERE role_name = 'cafe_owner' LIMIT 1`);
      if (roleRow) {
        await conn.execute(`INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)`, [ownerUserId, roleRow.id]);
      }

      return Number(cafeId);
    });
  },

  async createGig(cafeId, ownerUserId, payload) {
    const [[cafe]] = await pool.execute(
      `SELECT cf.id, cf.owner_user_id, c.is_active FROM cafes cf INNER JOIN cities c ON c.id = cf.city_id WHERE cf.id = ? LIMIT 1`,
      [cafeId]
    );
    if (!cafe) throw new ApiError(404, 'Cafe not found', 'CAFE_NOT_FOUND');
    if (Number(cafe.owner_user_id) !== Number(ownerUserId)) {
      throw new ApiError(403, 'Only the cafe owner can publish gigs', 'FORBIDDEN');
    }
    if (!cafe.is_active) {
      throw new ApiError(403, 'Gigs can only be hosted in Pune currently', 'CITY_NOT_OPERATIONAL');
    }

    const [res] = await pool.execute(
      `INSERT INTO cafe_gigs
        (cafe_id, band_id, performer_name, genre_id, event_name, description, event_date, start_time, end_time, cover_charge, special_offer, booking_rules, event_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled')`,
      [
        cafeId,
        payload.bandId ? Number(payload.bandId) : null,
        payload.performerName || null,
        payload.genreId ? Number(payload.genreId) : null,
        payload.eventName.trim(),
        payload.description || null,
        payload.eventDate,
        payload.startTime,
        payload.endTime || '23:00',
        Number(payload.coverCharge || 0),
        payload.specialOffer || null,
        payload.bookingRules || null,
      ]
    );
    return Number(res.insertId);
  },

  async bookTable({ gigId, tableId, userId, guestCount }) {
    return withTransaction(async (conn) => {
      const [[gig]] = await conn.execute(
        `SELECT cg.*, cf.name AS cafe_name, cf.owner_user_id, c.is_active
         FROM cafe_gigs cg
         INNER JOIN cafes cf ON cf.id = cg.cafe_id
         INNER JOIN cities c ON c.id = cf.city_id
         WHERE cg.id = ? FOR UPDATE`,
        [gigId]
      );
      if (!gig || gig.event_status === 'cancelled' || gig.event_status === 'completed') {
        throw new ApiError(404, 'Live gig not found or no longer accepting bookings', 'GIG_UNAVAILABLE');
      }
      if (!gig.is_active) {
        throw new ApiError(403, 'Table reservations are currently enabled only in Pune', 'CITY_NOT_OPERATIONAL');
      }

      const [[table]] = await conn.execute(
        `SELECT * FROM cafe_tables WHERE id = ? AND cafe_id = ? AND status = 'active' FOR UPDATE`,
        [tableId, gig.cafe_id]
      );
      if (!table) throw new ApiError(404, 'Cafe table not found', 'TABLE_NOT_FOUND');

      const guests = Math.max(1, Number(guestCount || 1));
      if (guests > Number(table.seating_capacity)) {
        throw new ApiError(
          400,
          `Guest count (${guests}) exceeds ${table.table_name} capacity (${table.seating_capacity})`,
          'CAPACITY_EXCEEDED'
        );
      }

      // Prevent duplicate reservation of the same table for this gig
      const [existing] = await conn.execute(
        `SELECT id FROM cafe_table_bookings
         WHERE cafe_gig_id = ? AND cafe_table_id = ? AND booking_status IN ('pending_payment', 'confirmed')
         FOR UPDATE`,
        [gigId, tableId]
      );
      if (existing.length > 0) {
        throw new ApiError(409, 'This table is already reserved for this gig', 'TABLE_ALREADY_BOOKED');
      }

      const totalAmount = Number(gig.cover_charge || 0);
      const initialStatus = totalAmount > 0 ? 'pending_payment' : 'confirmed';

      const [res] = await conn.execute(
        `INSERT INTO cafe_table_bookings
          (cafe_gig_id, cafe_table_id, user_id, booking_date, guest_count, booking_status, total_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [gigId, tableId, userId, gig.event_date, guests, initialStatus, totalAmount]
      );

      if (initialStatus === 'confirmed') {
        await notificationService.notify(
          {
            userId,
            type: 'cafe_table_booked',
            title: `Table Confirmed at ${gig.cafe_name}`,
            message: `${table.table_name} for ${guests} guests at "${gig.event_name}" is confirmed.`,
            relatedEntityType: 'cafe_table_booking',
            relatedEntityId: res.insertId,
            sendEmail: true,
          },
          conn
        );
      }

      return {
        id: Number(res.insertId),
        gigId: Number(gigId),
        cafeId: Number(gig.cafe_id),
        cafeName: gig.cafe_name,
        eventName: gig.event_name,
        tableId: Number(tableId),
        tableName: table.table_name,
        guestCount: guests,
        totalAmount,
        bookingStatus: initialStatus,
      };
    });
  },

  async cancelTableBooking(bookingId, userId) {
    return withTransaction(async (conn) => {
      const [[bk]] = await conn.execute(
        `SELECT ctb.*, cf.owner_user_id, cf.name AS cafe_name
         FROM cafe_table_bookings ctb
         INNER JOIN cafe_gigs cg ON cg.id = ctb.cafe_gig_id
         INNER JOIN cafes cf ON cf.id = cg.cafe_id
         WHERE ctb.id = ? FOR UPDATE`,
        [bookingId]
      );
      if (!bk) throw new ApiError(404, 'Table booking not found', 'BOOKING_NOT_FOUND');
      if (Number(bk.user_id) !== Number(userId) && Number(bk.owner_user_id) !== Number(userId)) {
        throw new ApiError(403, 'Not authorized to cancel this booking', 'FORBIDDEN');
      }
      if (bk.booking_status === 'cancelled' || bk.booking_status === 'completed') {
        throw new ApiError(400, `Cannot cancel a ${bk.booking_status} booking`, 'INVALID_STATUS');
      }
      await conn.execute(`UPDATE cafe_table_bookings SET booking_status = 'cancelled' WHERE id = ?`, [bookingId]);
      return { id: Number(bookingId), bookingStatus: 'cancelled' };
    });
  },

  async completeGig(gigId, ownerUserId) {
    return withTransaction(async (conn) => {
      const [[gig]] = await conn.execute(
        `SELECT cg.*, cf.owner_user_id FROM cafe_gigs cg INNER JOIN cafes cf ON cf.id = cg.cafe_id WHERE cg.id = ? FOR UPDATE`,
        [gigId]
      );
      if (!gig) throw new ApiError(404, 'Gig not found', 'GIG_NOT_FOUND');
      if (Number(gig.owner_user_id) !== Number(ownerUserId)) {
        throw new ApiError(403, 'Only cafe owner can mark gig completed', 'FORBIDDEN');
      }
      await conn.execute(`UPDATE cafe_gigs SET event_status = 'completed' WHERE id = ?`, [gigId]);
      await conn.execute(
        `UPDATE cafe_table_bookings SET booking_status = 'completed' WHERE cafe_gig_id = ? AND booking_status = 'confirmed'`,
        [gigId]
      );
      return { id: Number(gigId), eventStatus: 'completed' };
    });
  },

  async listMyBookings(userId) {
    const [rows] = await pool.execute(
      `SELECT ctb.id, ctb.cafe_gig_id AS gigId, cg.event_name AS eventName, cf.name AS cafeName,
              ct.table_name AS tableName, DATE_FORMAT(ctb.booking_date, '%Y-%m-%d') AS bookingDate,
              TIME_FORMAT(cg.start_time, '%H:%i') AS startTime,
              ctb.guest_count AS guestCount, ctb.total_amount AS totalAmount, ctb.booking_status AS bookingStatus
       FROM cafe_table_bookings ctb
       INNER JOIN cafe_gigs cg ON cg.id = ctb.cafe_gig_id
       INNER JOIN cafes cf ON cf.id = cg.cafe_id
       INNER JOIN cafe_tables ct ON ct.id = ctb.cafe_table_id
       WHERE ctb.user_id = ?
       ORDER BY ctb.booking_date DESC, ctb.id DESC`,
      [userId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id), gigId: Number(r.gigId), totalAmount: Number(r.totalAmount) }));
  },
};
