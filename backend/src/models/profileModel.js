import { pool, withTransaction } from '../config/database.js';
import { referenceModel } from './referenceModel.js';

export const profileModel = {
  calculateCompletion({ user, profile, specializations, genres, availability, portfolio, socialLinks }) {
    const requiredChecks = [
      { key: 'fullName', label: 'Full name', done: Boolean(user?.full_name) },
      { key: 'username', label: 'Unique username', done: Boolean(user?.username) },
      { key: 'emailVerified', label: 'Verified email', done: Boolean(user?.email_verified_at) },
      { key: 'city', label: 'Operational city (Pune)', done: Boolean(user?.city_id) },
      { key: 'preferredArea', label: 'Preferred area in Pune', done: Boolean(profile?.preferred_area_id || profile?.preferred_area) },
      { key: 'specializations', label: 'Instrument specializations', done: specializations.length > 0 },
      { key: 'genres', label: 'Music genres', done: genres.length > 0 },
      { key: 'skillLevel', label: 'Skill level', done: Boolean(profile?.skill_level) },
      { key: 'bio', label: 'Short musician bio', done: Boolean(profile?.bio && profile.bio.trim().length >= 10) },
    ];

    const optionalChecks = [
      { key: 'profilePhoto', label: 'Profile photo', done: Boolean(profile?.profile_photo_url || user?.avatar_url) },
      { key: 'dateOfBirth', label: 'Date of birth', done: Boolean(user?.date_of_birth) },
      { key: 'availability', label: 'Weekly availability slots', done: availability.length > 0 },
      { key: 'jamPreferences', label: 'Collaboration & timing preferences', done: Boolean(profile?.preferred_collaboration_type || profile?.preferred_jam_timings) },
      { key: 'portfolio', label: 'Performance samples / portfolio', done: portfolio.length > 0 },
      { key: 'socialLinks', label: 'Social / performance links', done: socialLinks.length > 0 },
    ];

    const completedRequired = requiredChecks.filter((c) => c.done).length;
    const completedOptional = optionalChecks.filter((c) => c.done).length;
    const total = requiredChecks.length + optionalChecks.length;
    const percentage = Math.round(((completedRequired + completedOptional) / total) * 100);

    return {
      percentage,
      isComplete: completedRequired === requiredChecks.length,
      requiredCompleted: completedRequired,
      requiredTotal: requiredChecks.length,
      optionalCompleted: completedOptional,
      optionalTotal: optionalChecks.length,
      missingRequired: requiredChecks.filter((c) => !c.done).map(({ key, label }) => ({ key, label })),
      missingOptional: optionalChecks.filter((c) => !c.done).map(({ key, label }) => ({ key, label })),
    };
  },

  async getFullProfileByUserId(userId, { includePrivate = false } = {}) {
    const [userRows] = await pool.execute(
      `SELECT u.*, c.city_name, c.slug AS city_slug,
              mp.id AS mp_id, mp.bio AS mp_bio, mp.overall_experience_years, mp.skill_level,
              mp.profile_photo_url, mp.avatar_style AS mp_avatar_style, mp.preferred_area_id,
              mp.preferred_area, mp.preferred_languages, mp.preferred_collaboration_type,
              mp.preferred_jam_timings, mp.expected_contribution_min, mp.expected_contribution_max,
              mp.average_rating, mp.review_count, mp.completed_jams_count,
              a.area_name AS resolved_area_name,
              up.avatar_style AS pref_avatar_style, up.profile_visibility, up.notification_preferences, up.preferred_language
       FROM users u
       LEFT JOIN cities c ON c.id = u.city_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       LEFT JOIN areas a ON a.id = mp.preferred_area_id
       LEFT JOIN user_preferences up ON up.user_id = u.id
       WHERE u.id = ? AND u.deleted_at IS NULL
       LIMIT 1`,
      [userId]
    );

    const row = userRows[0];
    if (!row) return null;

    const mpId = row.mp_id;
    let specializations = [];
    let genres = [];
    let availability = [];
    let portfolio = [];

    if (mpId) {
      const [specRows] = await pool.execute(
        `SELECT ms.id, ms.instrument_id AS instrumentId, i.instrument_name AS instrumentName,
                i.category, i.icon, ms.experience_years AS experienceYears,
                ms.skill_level AS skillLevel, ms.is_primary AS isPrimary
         FROM musician_specializations ms
         INNER JOIN instruments i ON i.id = ms.instrument_id
         WHERE ms.musician_profile_id = ?
         ORDER BY ms.is_primary DESC, ms.experience_years DESC`,
        [mpId]
      );
      specializations = specRows.map((s) => ({
        ...s,
        id: Number(s.id),
        instrumentId: Number(s.instrumentId),
        experienceYears: Number(s.experienceYears),
        isPrimary: Boolean(s.isPrimary),
      }));

      const [genreRows] = await pool.execute(
        `SELECT g.id, g.genre_name AS name
         FROM musician_genres mg
         INNER JOIN genres g ON g.id = mg.genre_id
         WHERE mg.musician_profile_id = ?
         ORDER BY g.genre_name ASC`,
        [mpId]
      );
      genres = genreRows.map((g) => ({ id: Number(g.id), name: g.name }));

      const [availRows] = await pool.execute(
        `SELECT id, weekday, TIME_FORMAT(start_time, '%H:%i') AS startTime,
                TIME_FORMAT(end_time, '%H:%i') AS endTime, availability_status AS status
         FROM musician_availability
         WHERE musician_profile_id = ?
         ORDER BY weekday ASC, start_time ASC`,
        [mpId]
      );
      availability = availRows.map((a) => ({ ...a, id: Number(a.id), weekday: Number(a.weekday) }));

      const [portRows] = await pool.execute(
        `SELECT id, media_type AS mediaType, media_url AS mediaUrl, title, description, created_at AS createdAt
         FROM musician_portfolio
         WHERE musician_profile_id = ?
         ORDER BY created_at DESC`,
        [mpId]
      );
      portfolio = portRows.map((p) => ({ ...p, id: Number(p.id) }));
    }

    const [socialRows] = await pool.execute(
      `SELECT id, platform, profile_url AS profileUrl
       FROM user_social_links
       WHERE user_id = ?
       ORDER BY platform ASC`,
      [userId]
    );
    const socialLinks = socialRows.map((s) => ({ ...s, id: Number(s.id) }));

    // Upcoming & past jams
    const [jamsRows] = await pool.execute(
      `SELECT j.id, j.title, j.scheduled_date AS scheduledDate, TIME_FORMAT(j.start_time, '%H:%i') AS startTime,
              j.duration_minutes AS durationMinutes, j.jam_status AS jamStatus, g.genre_name AS genre,
              COALESCE(s.name, j.custom_location) AS venueName, a.area_name AS areaName,
              CASE WHEN j.host_user_id = ? THEN 'Host' ELSE COALESCE(MAX(i.instrument_name), 'Participant') END AS roleLabel
       FROM jams j
       LEFT JOIN jam_participants jp ON jp.jam_id = j.id AND jp.user_id = ? AND jp.participation_status != 'cancelled'
       LEFT JOIN instruments i ON i.id = jp.instrument_id
       LEFT JOIN genres g ON g.id = j.genre_id
       LEFT JOIN studios s ON s.id = j.studio_id
       LEFT JOIN areas a ON a.id = j.area_id
       WHERE j.host_user_id = ? OR jp.user_id = ?
       GROUP BY j.id, j.title, j.scheduled_date, j.start_time, j.duration_minutes, j.jam_status, j.host_user_id, g.genre_name, s.name, j.custom_location, a.area_name
       ORDER BY j.scheduled_date DESC, j.start_time DESC
       LIMIT 20`,
      [userId, userId, userId, userId]
    );

    // Band memberships
    const [bandRows] = await pool.execute(
      `SELECT b.id, b.band_name AS bandName, b.logo_url AS logoUrl, g.genre_name AS genre,
              bm.member_role AS memberRole, b.average_rating AS averageRating
       FROM band_members bm
       INNER JOIN bands b ON b.id = bm.band_id
       LEFT JOIN genres g ON g.id = b.genre_id
       WHERE bm.user_id = ? AND b.band_status = 'active'`,
      [userId]
    );

    // Reviews received as musician
    const [reviewRows] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.interaction_type AS interactionType,
              r.created_at AS createdAt, u.full_name AS reviewerName, u.username AS reviewerUsername,
              u.avatar_url AS reviewerAvatar
       FROM reviews r
       INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = 'musician' AND r.target_id = ?
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [userId]
    );

    // Tutor bookings summary (only for profile owner or count for public)
    let tutorBookings = [];
    if (includePrivate) {
      const [tbRows] = await pool.execute(
        `SELECT tb.id, tb.booking_date AS bookingDate, TIME_FORMAT(tb.start_time, '%H:%i') AS startTime,
                TIME_FORMAT(tb.end_time, '%H:%i') AS endTime, tb.teaching_format AS teachingFormat,
                tb.amount, tb.booking_status AS bookingStatus,
                COALESCE(tp.display_name, tu.full_name) AS tutorName, tp.id AS tutorProfileId
         FROM tutor_bookings tb
         INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id
         INNER JOIN users tu ON tu.id = tp.user_id
         WHERE tb.student_user_id = ?
         ORDER BY tb.booking_date DESC
         LIMIT 20`,
        [userId]
      );
      tutorBookings = tbRows.map((b) => ({ ...b, id: Number(b.id), tutorProfileId: Number(b.tutorProfileId), amount: Number(b.amount) }));
    }

    let preferredLanguages = [];
    if (typeof row.preferred_languages === 'string') {
      try {
        preferredLanguages = JSON.parse(row.preferred_languages);
      } catch {
        preferredLanguages = [];
      }
    } else if (Array.isArray(row.preferred_languages)) {
      preferredLanguages = row.preferred_languages;
    }

    const completion = this.calculateCompletion({
      user: row,
      profile: {
        preferred_area_id: row.preferred_area_id,
        preferred_area: row.resolved_area_name || row.preferred_area,
        skill_level: row.skill_level,
        bio: row.mp_bio || row.bio,
        profile_photo_url: row.profile_photo_url,
        preferred_collaboration_type: row.preferred_collaboration_type,
        preferred_jam_timings: row.preferred_jam_timings,
      },
      specializations,
      genres,
      availability,
      portfolio,
      socialLinks,
    });

    const todayStr = new Date().toISOString().slice(0, 10);
    const upcomingJams = jamsRows.filter((j) => {
      const d = j.scheduledDate instanceof Date ? j.scheduledDate.toISOString().slice(0, 10) : String(j.scheduledDate);
      return d >= todayStr && j.jamStatus !== 'cancelled' && j.jamStatus !== 'completed';
    });
    const pastJams = jamsRows.filter((j) => {
      const d = j.scheduledDate instanceof Date ? j.scheduledDate.toISOString().slice(0, 10) : String(j.scheduledDate);
      return d < todayStr || j.jamStatus === 'completed';
    });

    const profileData = {
      id: Number(row.id),
      username: row.username,
      fullName: row.full_name,
      role: row.role,
      cityId: row.city_id ? Number(row.city_id) : null,
      cityName: row.city_name || 'Pune',
      preferredAreaId: row.preferred_area_id ? Number(row.preferred_area_id) : null,
      preferredArea: row.resolved_area_name || row.preferred_area || null,
      profilePhotoUrl: row.profile_photo_url || row.avatar_url || null,
      avatarStyle: row.pref_avatar_style || row.mp_avatar_style || 'masculine',
      bio: row.mp_bio || row.bio || '',
      overallExperienceYears: row.overall_experience_years !== null ? Number(row.overall_experience_years) : 0,
      skillLevel: row.skill_level || 'Intermediate',
      preferredLanguages,
      preferredLanguage: row.preferred_language || 'English',
      preferredCollaborationType: row.preferred_collaboration_type || null,
      preferredJamTimings: row.preferred_jam_timings || null,
      expectedContributionMin: row.expected_contribution_min !== null ? Number(row.expected_contribution_min) : null,
      expectedContributionMax: row.expected_contribution_max !== null ? Number(row.expected_contribution_max) : null,
      profileVisibility: row.profile_visibility || 'public',
      averageRating: Number(row.average_rating || 0),
      reviewCount: Number(row.review_count || 0),
      completedJamsCount: Number(row.completed_jams_count || 0),
      profileCompleted: Boolean(row.profile_completed_at),
      profileCompletedAt: row.profile_completed_at || null,
      specializations,
      genres,
      availability,
      portfolio,
      socialLinks,
      upcomingJams,
      pastJams,
      bandMemberships: bandRows.map((b) => ({ ...b, id: Number(b.id), averageRating: Number(b.averageRating || 0) })),
      reviewsReceived: reviewRows.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) })),
      completion,
    };

    if (includePrivate) {
      profileData.email = row.email;
      profileData.mobile = row.mobile;
      profileData.emailVerified = Boolean(row.email_verified_at);
      profileData.mobileVerified = Boolean(row.mobile_verified_at);
      profileData.dateOfBirth = row.date_of_birth || null;
      profileData.gender = row.gender || null;
      profileData.accountStatus = row.account_status;
      profileData.tutorBookings = tutorBookings;
      profileData.notificationPreferences =
        typeof row.notification_preferences === 'string'
          ? JSON.parse(row.notification_preferences)
          : (row.notification_preferences || { email: true, sms: true, inApp: true });
    }

    return profileData;
  },

  async updateProfile(userId, payload) {
    return withTransaction(async (conn) => {
      // Enforce Pune-only if cityId or citySlug is provided
      let cityId = null;
      if (payload.cityId || payload.citySlug) {
        const city = await referenceModel.assertActiveCity(payload.cityId || payload.citySlug, conn);
        cityId = Number(city.id);
      }

      // Resolve preferredAreaId if provided
      let preferredAreaId = payload.preferredAreaId ? Number(payload.preferredAreaId) : null;
      let preferredAreaName = payload.preferredArea || null;
      if (preferredAreaId) {
        const [aRows] = await conn.execute(`SELECT id, area_name FROM areas WHERE id = ? LIMIT 1`, [preferredAreaId]);
        if (aRows[0]) preferredAreaName = aRows[0].area_name;
      }

      // Update users table basic info
      const userUpdates = [];
      const userParams = [];
      if (payload.fullName !== undefined) {
        userUpdates.push('full_name = ?');
        userParams.push(String(payload.fullName).trim());
      }
      if (payload.dateOfBirth !== undefined) {
        userUpdates.push('date_of_birth = ?');
        userParams.push(payload.dateOfBirth || null);
      }
      if (payload.gender !== undefined) {
        userUpdates.push('gender = ?');
        userParams.push(payload.gender || null);
      }
      if (cityId !== null) {
        userUpdates.push('city_id = ?');
        userParams.push(cityId);
      }
      if (payload.profilePhotoUrl !== undefined) {
        userUpdates.push('avatar_url = ?');
        userParams.push(payload.profilePhotoUrl || null);
      }
      if (payload.bio !== undefined) {
        userUpdates.push('bio = ?');
        userParams.push(payload.bio || null);
      }
      if (Array.isArray(payload.specializations) && payload.specializations.length > 0) {
        const primary = payload.specializations.find((s) => s.isPrimary) || payload.specializations[0];
        if (primary?.instrumentId) {
          const [iRows] = await conn.execute(`SELECT instrument_name FROM instruments WHERE id = ? LIMIT 1`, [primary.instrumentId]);
          if (iRows[0]) {
            userUpdates.push('primary_instrument = ?');
            userParams.push(iRows[0].instrument_name);
          }
        }
      }

      if (userUpdates.length > 0) {
        userParams.push(userId);
        await conn.execute(`UPDATE users SET ${userUpdates.join(', ')} WHERE id = ?`, userParams);
      }

      // Ensure musician_profiles row exists
      await conn.execute(`INSERT IGNORE INTO musician_profiles (user_id) VALUES (?)`, [userId]);
      const [[mpRow]] = await conn.execute(`SELECT id FROM musician_profiles WHERE user_id = ? LIMIT 1`, [userId]);
      const mpId = mpRow.id;

      // Update musician_profiles
      const mpUpdates = [];
      const mpParams = [];
      const fieldsMap = [
        ['bio', 'bio'],
        ['overallExperienceYears', 'overall_experience_years'],
        ['skillLevel', 'skill_level'],
        ['profilePhotoUrl', 'profile_photo_url'],
        ['avatarStyle', 'avatar_style'],
        ['preferredCollaborationType', 'preferred_collaboration_type'],
        ['preferredJamTimings', 'preferred_jam_timings'],
        ['expectedContributionMin', 'expected_contribution_min'],
        ['expectedContributionMax', 'expected_contribution_max'],
      ];

      for (const [jsKey, col] of fieldsMap) {
        if (payload[jsKey] !== undefined) {
          mpUpdates.push(`${col} = ?`);
          mpParams.push(payload[jsKey] === '' ? null : payload[jsKey]);
        }
      }
      if (payload.preferredAreaId !== undefined) {
        mpUpdates.push('preferred_area_id = ?', 'preferred_area = ?');
        mpParams.push(preferredAreaId, preferredAreaName);
      } else if (payload.preferredArea !== undefined) {
        mpUpdates.push('preferred_area = ?');
        mpParams.push(payload.preferredArea || null);
      }
      if (Array.isArray(payload.preferredLanguages)) {
        mpUpdates.push('preferred_languages = ?');
        mpParams.push(JSON.stringify(payload.preferredLanguages));
      }

      if (mpUpdates.length > 0) {
        mpParams.push(mpId);
        await conn.execute(`UPDATE musician_profiles SET ${mpUpdates.join(', ')} WHERE id = ?`, mpParams);
      }

      // Update user_preferences
      await conn.execute(
        `INSERT INTO user_preferences (user_id, avatar_style, profile_visibility, preferred_language, notification_preferences)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           avatar_style = COALESCE(VALUES(avatar_style), avatar_style),
           profile_visibility = COALESCE(VALUES(profile_visibility), profile_visibility),
           preferred_language = COALESCE(VALUES(preferred_language), preferred_language),
           notification_preferences = COALESCE(VALUES(notification_preferences), notification_preferences)`,
        [
          userId,
          payload.avatarStyle || 'masculine',
          payload.profileVisibility || 'public',
          payload.preferredLanguage || 'English',
          payload.notificationPreferences ? JSON.stringify(payload.notificationPreferences) : null,
        ]
      );

      // Update specializations (per-instrument experience & skill level)
      if (Array.isArray(payload.specializations)) {
        await conn.execute(`DELETE FROM musician_specializations WHERE musician_profile_id = ?`, [mpId]);
        for (let idx = 0; idx < payload.specializations.length; idx++) {
          const spec = payload.specializations[idx];
          if (!spec?.instrumentId) continue;
          await conn.execute(
            `INSERT INTO musician_specializations
              (musician_profile_id, instrument_id, experience_years, skill_level, is_primary)
             VALUES (?, ?, ?, ?, ?)`,
            [
              mpId,
              Number(spec.instrumentId),
              Number(spec.experienceYears || 0),
              spec.skillLevel || 'Intermediate',
              spec.isPrimary ? 1 : (idx === 0 && !payload.specializations.some((s) => s.isPrimary) ? 1 : 0),
            ]
          );
        }
      }

      // Update genres
      if (Array.isArray(payload.genreIds)) {
        await conn.execute(`DELETE FROM musician_genres WHERE musician_profile_id = ?`, [mpId]);
        const genreNames = [];
        for (const gid of payload.genreIds) {
          await conn.execute(
            `INSERT IGNORE INTO musician_genres (musician_profile_id, genre_id) VALUES (?, ?)`,
            [mpId, Number(gid)]
          );
          const [[gRow]] = await conn.execute(`SELECT genre_name FROM genres WHERE id = ? LIMIT 1`, [Number(gid)]);
          if (gRow) genreNames.push(gRow.genre_name);
        }
        await conn.execute(`UPDATE users SET genres = ? WHERE id = ?`, [JSON.stringify(genreNames), userId]);
      }

      // Update weekly availability
      if (Array.isArray(payload.availability)) {
        await conn.execute(`DELETE FROM musician_availability WHERE musician_profile_id = ?`, [mpId]);
        for (const slot of payload.availability) {
          if (slot.weekday === undefined || !slot.startTime || !slot.endTime) continue;
          await conn.execute(
            `INSERT INTO musician_availability (musician_profile_id, weekday, start_time, end_time, availability_status)
             VALUES (?, ?, ?, ?, ?)`,
            [mpId, Number(slot.weekday), slot.startTime, slot.endTime, slot.status || 'available']
          );
        }
      }

      // Update social links
      if (Array.isArray(payload.socialLinks)) {
        await conn.execute(`DELETE FROM user_social_links WHERE user_id = ?`, [userId]);
        for (const link of payload.socialLinks) {
          if (!link?.platform || !link?.profileUrl) continue;
          await conn.execute(
            `INSERT INTO user_social_links (user_id, platform, profile_url) VALUES (?, ?, ?)`,
            [userId, String(link.platform).trim(), String(link.profileUrl).trim()]
          );
        }
      }

      // Update portfolio items
      if (Array.isArray(payload.portfolio)) {
        await conn.execute(`DELETE FROM musician_portfolio WHERE musician_profile_id = ?`, [mpId]);
        for (const item of payload.portfolio) {
          if (!item?.mediaUrl || !item?.title) continue;
          await conn.execute(
            `INSERT INTO musician_portfolio (musician_profile_id, media_type, media_url, title, description)
             VALUES (?, ?, ?, ?, ?)`,
            [mpId, item.mediaType || 'video', item.mediaUrl, item.title, item.description || null]
          );
        }
      }

      // Update user_locations if preferredAreaId was selected
      if (preferredAreaId) {
        const [[areaRow]] = await conn.execute(
          `SELECT latitude, longitude, area_name FROM areas WHERE id = ? LIMIT 1`,
          [preferredAreaId]
        );
        await conn.execute(`DELETE FROM user_locations WHERE user_id = ?`, [userId]);
        await conn.execute(
          `INSERT INTO user_locations (user_id, area_id, latitude, longitude, address, is_primary)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [userId, preferredAreaId, areaRow?.latitude || null, areaRow?.longitude || null, areaRow?.area_name || null]
        );
      }

      return true;
    });
  },

  async refreshCompletionStatus(userId) {
    const full = await this.getFullProfileByUserId(userId, { includePrivate: true });
    if (!full) return null;
    if (full.completion.isComplete && !full.profileCompleted) {
      await pool.execute(
        `UPDATE users SET profile_completed_at = CURRENT_TIMESTAMP WHERE id = ? AND profile_completed_at IS NULL`,
        [userId]
      );
      return this.getFullProfileByUserId(userId, { includePrivate: true });
    }
    return full;
  },

  async listPublicMusicians({ search = '', instrumentId = null, genreId = null, skillLevel = '', areaId = null, page = 1, limit = 20 }) {
    const offset = (Math.max(1, Number(page)) - 1) * Math.min(50, Number(limit));
    const pageSize = Math.min(50, Math.max(1, Number(limit)));

    let where = `WHERE u.is_active = 1 AND u.account_status = 'active' AND u.deleted_at IS NULL
                 AND COALESCE(up.profile_visibility, 'public') != 'private'`;
    const params = [];

    if (search) {
      where += ` AND (u.full_name LIKE ? OR u.username LIKE ? OR mp.bio LIKE ?)`;
      const term = `%${search.trim()}%`;
      params.push(term, term, term);
    }
    if (instrumentId) {
      where += ` AND EXISTS (SELECT 1 FROM musician_specializations ms WHERE ms.musician_profile_id = mp.id AND ms.instrument_id = ?)`;
      params.push(Number(instrumentId));
    }
    if (genreId) {
      where += ` AND EXISTS (SELECT 1 FROM musician_genres mg WHERE mg.musician_profile_id = mp.id AND mg.genre_id = ?)`;
      params.push(Number(genreId));
    }
    if (skillLevel) {
      where += ` AND mp.skill_level = ?`;
      params.push(skillLevel);
    }
    if (areaId) {
      where += ` AND mp.preferred_area_id = ?`;
      params.push(Number(areaId));
    }

    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.full_name AS fullName, c.city_name AS cityName,
              COALESCE(a.area_name, mp.preferred_area) AS preferredArea,
              COALESCE(mp.profile_photo_url, u.avatar_url) AS profilePhotoUrl,
              COALESCE(up.avatar_style, mp.avatar_style, 'masculine') AS avatarStyle,
              mp.bio, mp.skill_level AS skillLevel, mp.overall_experience_years AS overallExperienceYears,
              mp.average_rating AS averageRating, mp.review_count AS reviewCount,
              mp.completed_jams_count AS completedJamsCount, u.primary_instrument AS primaryInstrument
       FROM users u
       LEFT JOIN cities c ON c.id = u.city_id
       LEFT JOIN musician_profiles mp ON mp.user_id = u.id
       LEFT JOIN areas a ON a.id = mp.preferred_area_id
       LEFT JOIN user_preferences up ON up.user_id = u.id
       ${where}
       ORDER BY mp.average_rating DESC, mp.completed_jams_count DESC, u.id DESC
       LIMIT ? OFFSET ?`,
      [...params, pageSize, offset]
    );

    return rows.map((r) => ({
      ...r,
      id: Number(r.id),
      overallExperienceYears: r.overallExperienceYears !== null ? Number(r.overallExperienceYears) : 0,
      averageRating: Number(r.averageRating || 0),
      reviewCount: Number(r.reviewCount || 0),
      completedJamsCount: Number(r.completedJamsCount || 0),
    }));
  },
};
