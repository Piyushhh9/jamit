import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { referenceModel } from './referenceModel.js';
import { notificationService } from '../services/notificationService.js';

export const jamModel = {
  async list({
    search = '',
    genreId = null,
    instrumentId = null,
    experience = '',
    contribution = '',
    areaId = null,
    city = 'pune',
    onlyOpen = false,
    sortBy = 'date',
    lat = null,
    lng = null,
    page = 1,
    limit = 20,
  }) {
    if (city && city !== 'pune') {
      const cityRow = await referenceModel.getCityByIdOrSlug(city);
      if (cityRow && !cityRow.is_active) {
        return { items: [], total: 0, cityComingSoon: true, cityName: cityRow.name };
      }
    }

    const pageSize = Math.min(50, Math.max(1, Number(limit)));
    const offset = (Math.max(1, Number(page)) - 1) * pageSize;

    // Default Pune center coordinates if user/area lat/lng not provided
    let refLat = lat ? Number(lat) : 18.5204;
    let refLng = lng ? Number(lng) : 73.8567;
    if (areaId && !lat && !lng) {
      const [[aRow]] = await pool.execute(`SELECT latitude, longitude FROM areas WHERE id = ? LIMIT 1`, [Number(areaId)]);
      if (aRow?.latitude && aRow?.longitude) {
        refLat = Number(aRow.latitude);
        refLng = Number(aRow.longitude);
      }
    }

    let where = `WHERE j.jam_status IN ('published', 'full') AND c.is_active = 1`;
    const params = [];

    if (search) {
      where += ` AND (j.title LIKE ? OR j.description LIKE ? OR u.full_name LIKE ? OR COALESCE(s.name, j.custom_location) LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }
    if (genreId) {
      where += ` AND j.genre_id = ?`;
      params.push(Number(genreId));
    }
    if (instrumentId) {
      where += ` AND EXISTS (
        SELECT 1 FROM jam_required_instruments jri
        WHERE jri.jam_id = j.id AND jri.instrument_id = ? AND jri.accepted_count < jri.required_count
      )`;
      params.push(Number(instrumentId));
    }
    if (experience && experience !== 'All') {
      where += ` AND j.experience_preference LIKE ?`;
      params.push(`%${experience}%`);
    }
    if (contribution === 'free') {
      where += ` AND (j.contribution_enabled = 0 OR j.expected_contribution = 0)`;
    } else if (contribution === 'paid') {
      where += ` AND j.contribution_enabled = 1 AND j.expected_contribution > 0`;
    }
    if (areaId && sortBy !== 'distance') {
      where += ` AND j.area_id = ?`;
      params.push(Number(areaId));
    }
    if (onlyOpen) {
      where += ` AND EXISTS (SELECT 1 FROM jam_required_instruments jri WHERE jri.jam_id = j.id AND jri.accepted_count < jri.required_count)`;
    }

    let orderClause = 'ORDER BY j.scheduled_date ASC, j.start_time ASC, j.id DESC';
    if (sortBy === 'distance') {
      orderClause = 'ORDER BY distanceKm ASC, j.scheduled_date ASC';
    } else if (sortBy === 'newest') {
      orderClause = 'ORDER BY j.created_at DESC';
    } else if (sortBy === 'contribution-low') {
      orderClause = 'ORDER BY j.expected_contribution ASC, j.scheduled_date ASC';
    }

    const [rows] = await pool.execute(
      `SELECT j.id, j.host_user_id AS hostUserId, j.studio_id AS studioId, j.custom_location AS customLocation,
              j.title, j.description, j.genre_id AS genreId, g.genre_name AS genre, j.jam_type AS jamType,
              j.city_id AS cityId, c.city_name AS cityName, j.area_id AS areaId, a.area_name AS areaName,
              DATE_FORMAT(j.scheduled_date, '%Y-%m-%d') AS scheduledDate,
              TIME_FORMAT(j.start_time, '%H:%i') AS startTime,
              j.duration_minutes AS durationMinutes, j.expected_contribution AS expectedContribution,
              j.contribution_enabled AS contributionEnabled, j.experience_preference AS skillLevel,
              j.additional_requirements AS additionalRequirements, j.atmosphere, j.reference_tracks AS referenceTracks,
              j.jam_status AS jamStatus, j.published_at AS publishedAt,
              u.full_name AS hostName, u.username AS hostUsername, u.primary_instrument AS hostRole,
              COALESCE(mp.profile_photo_url, u.avatar_url) AS hostAvatar,
              COALESCE(mp.avatar_style, 'masculine') AS hostAvatarStyle,
              COALESCE(s.name, j.custom_location) AS venueName,
              ROUND(
                6371 * ACOS(
                  LEAST(1, GREATEST(-1,
                    COS(RADIANS(?)) * COS(RADIANS(COALESCE(s.latitude, a.latitude, 18.5204))) *
                    COS(RADIANS(COALESCE(s.longitude, a.longitude, 73.8567)) - RADIANS(?)) +
                    SIN(RADIANS(?)) * SIN(RADIANS(COALESCE(s.latitude, a.latitude, 18.5204)))
                  ))
                ), 2
              ) AS distanceKm
       FROM jams j
       INNER JOIN users u ON u.id = j.host_user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       INNER JOIN genres g ON g.id = j.genre_id
       INNER JOIN cities c ON c.id = j.city_id
       LEFT JOIN areas a ON a.id = j.area_id
       LEFT JOIN studios s ON s.id = j.studio_id
       ${where}
       ${orderClause}
       LIMIT ? OFFSET ?`,
      [refLat, refLng, refLat, ...params, pageSize, offset]
    );

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM jams j
       INNER JOIN users u ON u.id = j.host_user_id
       INNER JOIN cities c ON c.id = j.city_id
       LEFT JOIN studios s ON s.id = j.studio_id
       ${where}`,
      params
    );

    const enriched = await Promise.all(rows.map((r) => this.hydrateJamRow(r)));
    return { items: enriched, total: Number(countRow?.total || 0), cityComingSoon: false };
  },

  async hydrateJamRow(r) {
    const [reqInst] = await pool.execute(
      `SELECT jri.id, jri.instrument_id AS instrumentId,
              COALESCE(i.instrument_name, jri.custom_instrument_name) AS instrumentName,
              COALESCE(i.icon, '🎵') AS icon,
              jri.required_count AS requiredCount, jri.accepted_count AS acceptedCount,
              GREATEST(jri.required_count - jri.accepted_count, 0) AS openCount,
              jri.notes
       FROM jam_required_instruments jri
       LEFT JOIN instruments i ON i.id = jri.instrument_id
       WHERE jri.jam_id = ?
       ORDER BY jri.id ASC`,
      [r.id]
    );

    const totalRequired = reqInst.reduce((sum, x) => sum + Number(x.requiredCount), 0);
    const totalAccepted = reqInst.reduce((sum, x) => sum + Number(x.acceptedCount), 0);

    let refTracks = [];
    if (typeof r.referenceTracks === 'string') {
      try {
        refTracks = JSON.parse(r.referenceTracks);
      } catch {
        refTracks = [];
      }
    } else if (Array.isArray(r.referenceTracks)) {
      refTracks = r.referenceTracks;
    }

    return {
      id: Number(r.id),
      title: r.title,
      description: r.description,
      genreId: Number(r.genreId),
      genre: r.genre,
      jamType: r.jamType,
      cityId: Number(r.cityId),
      cityName: r.cityName,
      areaId: r.areaId ? Number(r.areaId) : null,
      areaName: r.areaName,
      location: r.areaName ? `${r.areaName}, ${r.cityName}` : r.cityName,
      venue: r.venueName || 'Pune Studio / Venue',
      studioId: r.studioId ? Number(r.studioId) : null,
      customLocation: r.customLocation,
      scheduledDate: r.scheduledDate,
      startTime: r.startTime,
      durationMinutes: Number(r.durationMinutes),
      expectedContribution: Number(r.expectedContribution || 0),
      contributionEnabled: Boolean(r.contributionEnabled),
      skillLevel: r.skillLevel,
      additionalRequirements: r.additionalRequirements,
      atmosphere: r.atmosphere,
      referenceTracks: refTracks,
      jamStatus: r.jamStatus,
      distanceKm: r.distanceKm !== undefined ? Number(r.distanceKm) : null,
      host: {
        id: Number(r.hostUserId),
        name: r.hostName,
        username: r.hostUsername,
        role: r.hostRole || 'Jam Host',
        avatar: r.hostAvatar,
        avatarStyle: r.hostAvatarStyle,
        verified: true,
      },
      lookingFor: reqInst.map((i) => ({
        id: Number(i.id),
        instrumentId: i.instrumentId ? Number(i.instrumentId) : null,
        instrument: i.instrumentName,
        icon: i.icon,
        requiredCount: Number(i.requiredCount),
        acceptedCount: Number(i.acceptedCount),
        count: Number(i.openCount),
        status: Number(i.openCount) > 0 ? 'needed' : 'filled',
        notes: i.notes,
      })),
      currentSlots: totalAccepted + 1,
      maxSlots: totalRequired + 1,
      openVacancies: Math.max(0, totalRequired - totalAccepted),
    };
  },

  async getById(jamId, viewerUserId = null) {
    const [rows] = await pool.execute(
      `SELECT j.id, j.host_user_id AS hostUserId, j.studio_id AS studioId, j.custom_location AS customLocation,
              j.title, j.description, j.genre_id AS genreId, g.genre_name AS genre, j.jam_type AS jamType,
              j.city_id AS cityId, c.city_name AS cityName, j.area_id AS areaId, a.area_name AS areaName,
              DATE_FORMAT(j.scheduled_date, '%Y-%m-%d') AS scheduledDate,
              TIME_FORMAT(j.start_time, '%H:%i') AS startTime,
              j.duration_minutes AS durationMinutes, j.expected_contribution AS expectedContribution,
              j.contribution_enabled AS contributionEnabled, j.experience_preference AS skillLevel,
              j.additional_requirements AS additionalRequirements, j.atmosphere, j.reference_tracks AS referenceTracks,
              j.jam_status AS jamStatus, j.published_at AS publishedAt,
              u.full_name AS hostName, u.username AS hostUsername, u.primary_instrument AS hostRole,
              COALESCE(mp.profile_photo_url, u.avatar_url) AS hostAvatar,
              COALESCE(mp.avatar_style, 'masculine') AS hostAvatarStyle,
              COALESCE(s.name, j.custom_location) AS venueName
       FROM jams j
       INNER JOIN users u ON u.id = j.host_user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       INNER JOIN genres g ON g.id = j.genre_id
       INNER JOIN cities c ON c.id = j.city_id
       LEFT JOIN areas a ON a.id = j.area_id
       LEFT JOIN studios s ON s.id = j.studio_id
       WHERE j.id = ?
       LIMIT 1`,
      [jamId]
    );
    if (!rows[0]) return null;
    const jam = await this.hydrateJamRow(rows[0]);

    const [participants] = await pool.execute(
      `SELECT jp.id, jp.user_id AS userId, u.full_name AS fullName, u.username,
              COALESCE(mp.profile_photo_url, u.avatar_url) AS avatar,
              COALESCE(mp.avatar_style, 'masculine') AS avatarStyle,
              COALESCE(i.instrument_name, jri.custom_instrument_name) AS instrumentName,
              jp.participation_status AS participationStatus, jp.attendance_status AS attendanceStatus,
              cr.contribution_status AS contributionStatus, cr.amount AS contributionAmount
       FROM jam_participants jp
       INNER JOIN users u ON u.id = jp.user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       LEFT JOIN instruments i ON i.id = jp.instrument_id
       LEFT JOIN jam_required_instruments jri ON jri.id = jp.required_instrument_id
       LEFT JOIN contribution_records cr ON cr.jam_id = jp.jam_id AND cr.participant_user_id = jp.user_id
       WHERE jp.jam_id = ? AND jp.participation_status != 'cancelled'
       ORDER BY jp.joined_at ASC`,
      [jamId]
    );

    const [updates] = await pool.execute(
      `SELECT ju.id, ju.update_type AS updateType, ju.message, ju.created_at AS createdAt, u.full_name AS updatedByName
       FROM jam_updates ju
       INNER JOIN users u ON u.id = ju.updated_by
       WHERE ju.jam_id = ?
       ORDER BY ju.created_at DESC
       LIMIT 20`,
      [jamId]
    );

    jam.participants = participants.map((p) => ({
      ...p,
      id: Number(p.id),
      userId: Number(p.userId),
      contributionAmount: p.contributionAmount !== null ? Number(p.contributionAmount) : null,
    }));
    jam.updates = updates.map((u) => ({ ...u, id: Number(u.id) }));

    if (viewerUserId && Number(viewerUserId) === jam.host.id) {
      jam.applications = await this.listApplicationsForJam(jamId, viewerUserId);
    } else if (viewerUserId) {
      const [myAppRows] = await pool.execute(
        `SELECT id, required_instrument_id AS requiredInstrumentId, application_status AS status, applied_at AS appliedAt
         FROM jam_applications WHERE jam_id = ? AND applicant_user_id = ?`,
        [jamId, viewerUserId]
      );
      jam.myApplications = myAppRows.map((a) => ({ ...a, id: Number(a.id), requiredInstrumentId: Number(a.requiredInstrumentId) }));
    }

    return jam;
  },

  async create(hostUserId, payload) {
    return withTransaction(async (conn) => {
      const activeCity = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug || 'pune', conn);

      let areaId = payload.areaId ? Number(payload.areaId) : null;
      if (payload.studioId) {
        const [[studioRow]] = await conn.execute(
          `SELECT id, city_id, area_id FROM studios WHERE id = ? AND status = 'active' LIMIT 1`,
          [Number(payload.studioId)]
        );
        if (!studioRow) throw new ApiError(404, 'Selected studio not found', 'STUDIO_NOT_FOUND');
        if (Number(studioRow.city_id) !== Number(activeCity.id)) {
          throw new ApiError(403, 'Selected studio is not in an operational city', 'CITY_NOT_OPERATIONAL');
        }
        if (!areaId) areaId = studioRow.area_id;
      }

      const [res] = await conn.execute(
        `INSERT INTO jams
          (host_user_id, studio_id, custom_location, title, description, genre_id, jam_type,
           city_id, area_id, scheduled_date, start_time, duration_minutes,
           expected_contribution, contribution_enabled, experience_preference,
           additional_requirements, atmosphere, reference_tracks, jam_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          hostUserId,
          payload.studioId ? Number(payload.studioId) : null,
          payload.customLocation || null,
          payload.title.trim(),
          payload.description.trim(),
          Number(payload.genreId),
          payload.jamType || 'Open Jam',
          activeCity.id,
          areaId,
          payload.scheduledDate,
          payload.startTime,
          Number(payload.durationMinutes || 120),
          Number(payload.expectedContribution || 0),
          payload.contributionEnabled ? 1 : 0,
          payload.experiencePreference || 'All Skill Levels',
          payload.additionalRequirements || null,
          payload.atmosphere || 'Creative • Collaborative',
          Array.isArray(payload.referenceTracks) ? JSON.stringify(payload.referenceTracks) : null,
          payload.jamStatus === 'draft' ? 'draft' : 'published',
        ]
      );
      const jamId = res.insertId;

      const reqList = Array.isArray(payload.requiredInstruments) ? payload.requiredInstruments : [];
      for (const item of reqList) {
        if (!item?.instrumentId && !item?.customInstrumentName) continue;
        const count = Math.max(1, Number(item.requiredCount || 1));
        await conn.execute(
          `INSERT INTO jam_required_instruments (jam_id, instrument_id, custom_instrument_name, required_count, accepted_count, notes)
           VALUES (?, ?, ?, ?, 0, ?)`,
          [jamId, item.instrumentId ? Number(item.instrumentId) : null, item.customInstrumentName || null, count, item.notes || null]
        );
      }

      return Number(jamId);
    });
  },

  async updateJam(jamId, hostUserId, payload) {
    return withTransaction(async (conn) => {
      const [[jam]] = await conn.execute(`SELECT * FROM jams WHERE id = ? FOR UPDATE`, [jamId]);
      if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
      if (Number(jam.host_user_id) !== Number(hostUserId)) {
        throw new ApiError(403, 'Only the jam host can edit this jam', 'FORBIDDEN');
      }
      if (jam.jam_status === 'cancelled' || jam.jam_status === 'completed') {
        throw new ApiError(400, `Cannot edit a ${jam.jam_status} jam`, 'INVALID_STATUS');
      }

      const fields = [];
      const params = [];
      const updatable = [
        ['title', 'title'],
        ['description', 'description'],
        ['genreId', 'genre_id'],
        ['jamType', 'jam_type'],
        ['scheduledDate', 'scheduled_date'],
        ['startTime', 'start_time'],
        ['durationMinutes', 'duration_minutes'],
        ['expectedContribution', 'expected_contribution'],
        ['experiencePreference', 'experience_preference'],
        ['additionalRequirements', 'additional_requirements'],
        ['atmosphere', 'atmosphere'],
      ];
      for (const [jsKey, col] of updatable) {
        if (payload[jsKey] !== undefined) {
          fields.push(`${col} = ?`);
          params.push(payload[jsKey]);
        }
      }
      if (payload.contributionEnabled !== undefined) {
        fields.push('contribution_enabled = ?');
        params.push(payload.contributionEnabled ? 1 : 0);
      }
      if (payload.jamStatus === 'published' && jam.jam_status === 'draft') {
        fields.push("jam_status = 'published', published_at = CURRENT_TIMESTAMP");
      }

      if (fields.length > 0) {
        params.push(jamId);
        await conn.execute(`UPDATE jams SET ${fields.join(', ')} WHERE id = ?`, params);
      }

      // Update vacancy counts safely if provided (never below accepted_count)
      if (Array.isArray(payload.requiredInstruments)) {
        for (const item of payload.requiredInstruments) {
          if (item.id) {
            await conn.execute(
              `UPDATE jam_required_instruments
               SET required_count = GREATEST(accepted_count, ?)
               WHERE id = ? AND jam_id = ?`,
              [Math.max(1, Number(item.requiredCount || 1)), Number(item.id), jamId]
            );
          } else if (item.instrumentId || item.customInstrumentName) {
            await conn.execute(
              `INSERT INTO jam_required_instruments (jam_id, instrument_id, custom_instrument_name, required_count, accepted_count)
               VALUES (?, ?, ?, ?, 0)`,
              [jamId, item.instrumentId ? Number(item.instrumentId) : null, item.customInstrumentName || null, Math.max(1, Number(item.requiredCount || 1))]
            );
          }
        }
      }

      await conn.execute(
        `INSERT INTO jam_updates (jam_id, updated_by, update_type, message) VALUES (?, ?, 'edited', ?)`,
        [jamId, hostUserId, payload.updateMessage || 'Host updated jam session details.']
      );

      // Notify confirmed participants
      const [participants] = await conn.execute(
        `SELECT user_id FROM jam_participants WHERE jam_id = ? AND participation_status = 'confirmed'`,
        [jamId]
      );
      for (const p of participants) {
        await notificationService.notify(
          {
            userId: p.user_id,
            type: 'jam_updated',
            title: `Jam Updated: ${payload.title || jam.title}`,
            message: payload.updateMessage || 'The host updated details for your upcoming jam session.',
            relatedEntityType: 'jam',
            relatedEntityId: jamId,
          },
          conn
        );
      }

      return true;
    });
  },

  async cancelJam(jamId, hostUserId, reason = '') {
    return withTransaction(async (conn) => {
      const [[jam]] = await conn.execute(`SELECT * FROM jams WHERE id = ? FOR UPDATE`, [jamId]);
      if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
      if (Number(jam.host_user_id) !== Number(hostUserId)) {
        throw new ApiError(403, 'Only the host can cancel this jam', 'FORBIDDEN');
      }

      await conn.execute(`UPDATE jams SET jam_status = 'cancelled' WHERE id = ?`, [jamId]);
      await conn.execute(
        `UPDATE jam_applications SET application_status = 'rejected', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?
         WHERE jam_id = ? AND application_status = 'pending'`,
        [hostUserId, jamId]
      );
      await conn.execute(
        `UPDATE jam_participants SET participation_status = 'cancelled' WHERE jam_id = ?`,
        [jamId]
      );
      await conn.execute(
        `INSERT INTO jam_updates (jam_id, updated_by, update_type, message) VALUES (?, ?, 'cancelled', ?)`,
        [jamId, hostUserId, reason || 'Jam session was cancelled by host.']
      );

      const [participants] = await conn.execute(
        `SELECT user_id FROM jam_participants WHERE jam_id = ?`,
        [jamId]
      );
      for (const p of participants) {
        await notificationService.notify(
          {
            userId: p.user_id,
            type: 'jam_cancelled',
            title: `Jam Cancelled: ${jam.title}`,
            message: reason || 'Unfortunately, this jam session has been cancelled by the host.',
            relatedEntityType: 'jam',
            relatedEntityId: jamId,
            sendEmail: true,
          },
          conn
        );
      }

      return { id: Number(jamId), jamStatus: 'cancelled' };
    });
  },

  async completeJam(jamId, hostUserId) {
    return withTransaction(async (conn) => {
      const [[jam]] = await conn.execute(`SELECT * FROM jams WHERE id = ? FOR UPDATE`, [jamId]);
      if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
      if (Number(jam.host_user_id) !== Number(hostUserId)) {
        throw new ApiError(403, 'Only the host can mark this jam completed', 'FORBIDDEN');
      }
      if (jam.jam_status === 'cancelled') {
        throw new ApiError(400, 'Cancelled jam cannot be completed', 'INVALID_STATUS');
      }

      await conn.execute(`UPDATE jams SET jam_status = 'completed' WHERE id = ?`, [jamId]);
      await conn.execute(
        `UPDATE jam_participants SET participation_status = 'completed', attendance_status = 'attended'
         WHERE jam_id = ? AND participation_status = 'confirmed'`,
        [jamId]
      );

      // Increment completed_jams_count for host and confirmed participants
      await conn.execute(
        `UPDATE musician_profiles SET completed_jams_count = completed_jams_count + 1 WHERE user_id = ?`,
        [hostUserId]
      );
      await conn.execute(
        `UPDATE musician_profiles mp
         INNER JOIN jam_participants jp ON jp.user_id = mp.user_id
         SET mp.completed_jams_count = mp.completed_jams_count + 1
         WHERE jp.jam_id = ? AND jp.participation_status = 'completed'`,
        [jamId]
      );

      return { id: Number(jamId), jamStatus: 'completed' };
    });
  },

  async applyToJam({ jamId, applicantUserId, requiredInstrumentId, message = '' }) {
    return withTransaction(async (conn) => {
      const [[jam]] = await conn.execute(
        `SELECT j.*, c.is_active FROM jams j INNER JOIN cities c ON c.id = j.city_id WHERE j.id = ? FOR UPDATE`,
        [jamId]
      );
      if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
      if (!jam.is_active) throw new ApiError(403, 'Jam city is not active', 'CITY_NOT_OPERATIONAL');
      if (jam.jam_status !== 'published') {
        throw new ApiError(400, `Cannot apply to a jam with status ${jam.jam_status}`, 'JAM_NOT_OPEN');
      }
      if (Number(jam.host_user_id) === Number(applicantUserId)) {
        throw new ApiError(400, 'Host cannot apply to their own jam session', 'HOST_CANNOT_APPLY');
      }

      const [[reqSlot]] = await conn.execute(
        `SELECT * FROM jam_required_instruments WHERE id = ? AND jam_id = ? FOR UPDATE`,
        [requiredInstrumentId, jamId]
      );
      if (!reqSlot) {
        throw new ApiError(404, 'Requested instrument slot not found for this jam', 'SLOT_NOT_FOUND');
      }
      if (reqSlot.accepted_count >= reqSlot.required_count) {
        throw new ApiError(409, 'All vacancies for this instrument have been filled', 'VACANCY_FILLED');
      }

      const [[existingApp]] = await conn.execute(
        `SELECT id, application_status FROM jam_applications
         WHERE jam_id = ? AND applicant_user_id = ? AND required_instrument_id = ? LIMIT 1`,
        [jamId, applicantUserId, requiredInstrumentId]
      );
      if (existingApp) {
        throw new ApiError(409, `You have already applied for this slot (${existingApp.application_status})`, 'DUPLICATE_APPLICATION');
      }

      const [res] = await conn.execute(
        `INSERT INTO jam_applications (jam_id, applicant_user_id, required_instrument_id, instrument_id, message, application_status)
         VALUES (?, ?, ?, ?, ?, 'pending')`,
        [jamId, applicantUserId, requiredInstrumentId, reqSlot.instrument_id, message || null]
      );

      const [[applicant]] = await conn.execute(`SELECT full_name FROM users WHERE id = ? LIMIT 1`, [applicantUserId]);
      await notificationService.notify(
        {
          userId: jam.host_user_id,
          type: 'jam_application_received',
          title: `New Jam Application: ${jam.title}`,
          message: `${applicant?.full_name || 'A musician'} applied to join your jam.`,
          relatedEntityType: 'jam',
          relatedEntityId: jamId,
          sendEmail: true,
        },
        conn
      );

      return { id: Number(res.insertId), jamId: Number(jamId), applicationStatus: 'pending' };
    });
  },

  async listApplicationsForJam(jamId, hostUserId) {
    const [[jam]] = await pool.execute(`SELECT host_user_id FROM jams WHERE id = ? LIMIT 1`, [jamId]);
    if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
    if (Number(jam.host_user_id) !== Number(hostUserId)) {
      throw new ApiError(403, 'Only the jam host can review applications', 'FORBIDDEN');
    }

    const [rows] = await pool.execute(
      `SELECT ja.id, ja.jam_id AS jamId, ja.applicant_user_id AS applicantUserId,
              ja.required_instrument_id AS requiredInstrumentId,
              COALESCE(i.instrument_name, jri.custom_instrument_name) AS instrumentName,
              ja.message, ja.application_status AS status, ja.applied_at AS appliedAt,
              u.full_name AS applicantName, u.username AS applicantUsername,
              COALESCE(mp.profile_photo_url, u.avatar_url) AS applicantAvatar,
              COALESCE(mp.avatar_style, 'masculine') AS applicantAvatarStyle,
              mp.skill_level AS applicantSkillLevel,
              mp.overall_experience_years AS applicantExperienceYears,
              mp.average_rating AS applicantRating,
              mp.completed_jams_count AS applicantCompletedJams
       FROM jam_applications ja
       INNER JOIN users u ON u.id = ja.applicant_user_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       LEFT JOIN jam_required_instruments jri ON jri.id = ja.required_instrument_id
       LEFT JOIN instruments i ON i.id = COALESCE(ja.instrument_id, jri.instrument_id)
       WHERE ja.jam_id = ?
       ORDER BY FIELD(ja.application_status, 'pending', 'accepted', 'rejected', 'withdrawn'), ja.applied_at DESC`,
      [jamId]
    );

    const enriched = await Promise.all(
      rows.map(async (r) => {
        const [specs] = await pool.execute(
          `SELECT i.instrument_name AS instrumentName, ms.experience_years AS experienceYears, ms.skill_level AS skillLevel
           FROM musician_specializations ms
           INNER JOIN musician_profiles mp ON mp.id = ms.musician_profile_id
           INNER JOIN instruments i ON i.id = ms.instrument_id
           WHERE mp.user_id = ?`,
          [r.applicantUserId]
        );
        return {
          ...r,
          id: Number(r.id),
          jamId: Number(r.jamId),
          applicantUserId: Number(r.applicantUserId),
          requiredInstrumentId: r.requiredInstrumentId ? Number(r.requiredInstrumentId) : null,
          applicantExperienceYears: Number(r.applicantExperienceYears || 0),
          applicantRating: Number(r.applicantRating || 0),
          applicantCompletedJams: Number(r.applicantCompletedJams || 0),
          applicantSpecializations: specs.map((s) => ({ ...s, experienceYears: Number(s.experienceYears) })),
        };
      })
    );

    return enriched;
  },

  async reviewApplication({ jamId, applicationId, reviewerUserId, decision }) {
    if (!['accept', 'reject'].includes(decision)) {
      throw new ApiError(400, 'Decision must be accept or reject', 'VALIDATION_ERROR');
    }

    return withTransaction(async (conn) => {
      const [[jam]] = await conn.execute(`SELECT * FROM jams WHERE id = ? FOR UPDATE`, [jamId]);
      if (!jam) throw new ApiError(404, 'Jam not found', 'JAM_NOT_FOUND');
      if (Number(jam.host_user_id) !== Number(reviewerUserId)) {
        throw new ApiError(403, 'Only the jam host can accept or reject applicants', 'FORBIDDEN');
      }

      const [[appRow]] = await conn.execute(
        `SELECT * FROM jam_applications WHERE id = ? AND jam_id = ? FOR UPDATE`,
        [applicationId, jamId]
      );
      if (!appRow) throw new ApiError(404, 'Application not found', 'APPLICATION_NOT_FOUND');
      if (Number(appRow.applicant_user_id) === Number(reviewerUserId)) {
        throw new ApiError(403, 'Cannot approve your own application', 'FORBIDDEN');
      }
      if (appRow.application_status !== 'pending') {
        throw new ApiError(409, `Application is already ${appRow.application_status}`, 'INVALID_STATUS');
      }

      if (decision === 'reject') {
        await conn.execute(
          `UPDATE jam_applications SET application_status = 'rejected', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?
           WHERE id = ?`,
          [reviewerUserId, applicationId]
        );
        await notificationService.notify(
          {
            userId: appRow.applicant_user_id,
            type: 'jam_application_rejected',
            title: `Update on Jam: ${jam.title}`,
            message: 'The host was unable to fit your slot in this jam session.',
            relatedEntityType: 'jam',
            relatedEntityId: jamId,
          },
          conn
        );
        return { applicationId: Number(applicationId), status: 'rejected' };
      }

      // Accept: Lock instrument vacancy row and reserve atomically
      const [[slot]] = await conn.execute(
        `SELECT * FROM jam_required_instruments WHERE id = ? AND jam_id = ? FOR UPDATE`,
        [appRow.required_instrument_id, jamId]
      );
      if (!slot || slot.accepted_count >= slot.required_count) {
        throw new ApiError(409, 'All vacancies for this instrument have already been claimed', 'VACANCY_FILLED');
      }

      const [incResult] = await conn.execute(
        `UPDATE jam_required_instruments
         SET accepted_count = accepted_count + 1
         WHERE id = ? AND accepted_count < required_count`,
        [slot.id]
      );
      if (incResult.affectedRows === 0) {
        throw new ApiError(409, 'Vacancy could not be reserved because it is already full', 'VACANCY_FILLED');
      }

      await conn.execute(
        `UPDATE jam_applications SET application_status = 'accepted', reviewed_at = CURRENT_TIMESTAMP, reviewed_by = ?
         WHERE id = ?`,
        [reviewerUserId, applicationId]
      );

      await conn.execute(
        `INSERT INTO jam_participants (jam_id, user_id, required_instrument_id, instrument_id, participation_status)
         VALUES (?, ?, ?, ?, 'confirmed')
         ON DUPLICATE KEY UPDATE participation_status = 'confirmed', required_instrument_id = VALUES(required_instrument_id)`,
        [jamId, appRow.applicant_user_id, slot.id, slot.instrument_id]
      );

      if (jam.contribution_enabled && Number(jam.expected_contribution) > 0) {
        await conn.execute(
          `INSERT IGNORE INTO contribution_records (jam_id, participant_user_id, amount, contribution_status)
           VALUES (?, ?, ?, 'pending')`,
          [jamId, appRow.applicant_user_id, Number(jam.expected_contribution)]
        );
      }

      // Check if all instrument slots are now filled
      const [[remaining]] = await conn.execute(
        `SELECT COALESCE(SUM(GREATEST(required_count - accepted_count, 0)), 0) AS openCount
         FROM jam_required_instruments WHERE jam_id = ?`,
        [jamId]
      );
      if (Number(remaining?.openCount || 0) === 0) {
        await conn.execute(`UPDATE jams SET jam_status = 'full' WHERE id = ?`, [jamId]);
      }

      await notificationService.notify(
        {
          userId: appRow.applicant_user_id,
          type: 'jam_application_accepted',
          title: `You're in! ${jam.title}`,
          message: 'The jam host accepted your application and reserved your instrument slot.',
          relatedEntityType: 'jam',
          relatedEntityId: jamId,
          sendEmail: true,
        },
        conn
      );

      return { applicationId: Number(applicationId), status: 'accepted', openRemaining: Number(remaining?.openCount || 0) };
    });
  },

  async listMyJams(userId) {
    const [rows] = await pool.execute(
      `SELECT DISTINCT j.id, j.title, j.jam_status AS jamStatus,
              DATE_FORMAT(j.scheduled_date, '%Y-%m-%d') AS scheduledDate,
              TIME_FORMAT(j.start_time, '%H:%i') AS startTime,
              j.expected_contribution AS expectedContribution, j.contribution_enabled AS contributionEnabled,
              g.genre_name AS genre, COALESCE(s.name, j.custom_location) AS venueName, a.area_name AS areaName,
              CASE WHEN j.host_user_id = ? THEN 'Host' ELSE COALESCE(i.instrument_name, 'Participant') END AS roleLabel,
              (j.host_user_id = ?) AS isHost,
              cr.contribution_status AS contributionStatus
       FROM jams j
       INNER JOIN genres g ON g.id = j.genre_id
       LEFT JOIN studios s ON s.id = j.studio_id
       LEFT JOIN areas a ON a.id = j.area_id
       LEFT JOIN jam_participants jp ON jp.jam_id = j.id AND jp.user_id = ? AND jp.participation_status != 'cancelled'
       LEFT JOIN instruments i ON i.id = jp.instrument_id
       LEFT JOIN contribution_records cr ON cr.jam_id = j.id AND cr.participant_user_id = ?
       WHERE j.host_user_id = ? OR jp.user_id = ?
       ORDER BY j.scheduled_date DESC, j.start_time DESC`,
      [userId, userId, userId, userId, userId, userId]
    );
    return rows.map((r) => ({
      ...r,
      id: Number(r.id),
      isHost: Boolean(r.isHost),
      contributionEnabled: Boolean(r.contributionEnabled),
      expectedContribution: Number(r.expectedContribution || 0),
    }));
  },
};
