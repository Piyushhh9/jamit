import { pool, withTransaction } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';
import { notificationService } from '../services/notificationService.js';

export const reviewModel = {
  async createVerifiedReview({ reviewerUserId, targetType, targetId, interactionType, interactionId, rating, reviewText = '' }) {
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new ApiError(400, 'Rating must be an integer between 1 and 5', 'VALIDATION_ERROR');
    }

    return withTransaction(async (conn) => {
      let revieweeUserId = null;
      let notifyTitle = 'You received a new review! ★';

      if (interactionType === 'jam_participant' && targetType === 'musician') {
        if (Number(reviewerUserId) === Number(targetId)) {
          throw new ApiError(400, 'You cannot review yourself', 'SELF_REVIEW');
        }
        const [[jam]] = await conn.execute(`SELECT id, host_user_id, jam_status FROM jams WHERE id = ? LIMIT 1`, [interactionId]);
        if (!jam || jam.jam_status !== 'completed') {
          throw new ApiError(403, 'Reviews are allowed only after a jam session is completed', 'INTERACTION_NOT_COMPLETED');
        }
        // Verify both reviewer and target participated in this completed jam (host or completed participant)
        const checkInvolved = async (uid) => {
          if (Number(jam.host_user_id) === Number(uid)) return true;
          const [[jp]] = await conn.execute(
            `SELECT id FROM jam_participants WHERE jam_id = ? AND user_id = ? AND participation_status = 'completed' LIMIT 1`,
            [interactionId, uid]
          );
          return Boolean(jp);
        };
        if (!(await checkInvolved(reviewerUserId)) || !(await checkInvolved(targetId))) {
          throw new ApiError(403, 'Only participants of this completed jam can review each other', 'NOT_PARTICIPANT');
        }
        revieweeUserId = Number(targetId);
      } else if (interactionType === 'studio_booking' && targetType === 'studio') {
        const [[bk]] = await conn.execute(
          `SELECT sb.*, s.owner_user_id, s.name FROM studio_bookings sb INNER JOIN studios s ON s.id = sb.studio_id
           WHERE sb.id = ? LIMIT 1`,
          [interactionId]
        );
        if (!bk || Number(bk.user_id) !== Number(reviewerUserId) || Number(bk.studio_id) !== Number(targetId)) {
          throw new ApiError(403, 'You can only review studios you booked', 'NOT_AUTHORIZED');
        }
        if (bk.booking_status !== 'completed') {
          throw new ApiError(403, 'You can review a studio only after your booking is completed', 'INTERACTION_NOT_COMPLETED');
        }
        revieweeUserId = Number(bk.owner_user_id);
        notifyTitle = `New Review for ${bk.name}`;
      } else if (interactionType === 'tutor_booking' && targetType === 'tutor') {
        const [[bk]] = await conn.execute(
          `SELECT tb.*, tp.user_id AS tutorUserId FROM tutor_bookings tb INNER JOIN tutor_profiles tp ON tp.id = tb.tutor_profile_id
           WHERE tb.id = ? LIMIT 1`,
          [interactionId]
        );
        if (!bk || Number(bk.student_user_id) !== Number(reviewerUserId) || Number(bk.tutor_profile_id) !== Number(targetId)) {
          throw new ApiError(403, 'You can only review tutors from your own lessons', 'NOT_AUTHORIZED');
        }
        if (bk.booking_status !== 'completed') {
          throw new ApiError(403, 'You can review a tutor only after a completed lesson', 'INTERACTION_NOT_COMPLETED');
        }
        revieweeUserId = Number(bk.tutorUserId);
      } else if (interactionType === 'cafe_table_booking' && targetType === 'cafe') {
        const [[bk]] = await conn.execute(
          `SELECT ctb.*, cg.cafe_id, cf.owner_user_id, cf.name
           FROM cafe_table_bookings ctb
           INNER JOIN cafe_gigs cg ON cg.id = ctb.cafe_gig_id
           INNER JOIN cafes cf ON cf.id = cg.cafe_id
           WHERE ctb.id = ? LIMIT 1`,
          [interactionId]
        );
        if (!bk || Number(bk.user_id) !== Number(reviewerUserId) || Number(bk.cafe_id) !== Number(targetId)) {
          throw new ApiError(403, 'You can only review cafés you visited via a booking', 'NOT_AUTHORIZED');
        }
        if (bk.booking_status !== 'completed') {
          throw new ApiError(403, 'You can review a café only after your event visit is completed', 'INTERACTION_NOT_COMPLETED');
        }
        revieweeUserId = Number(bk.owner_user_id);
        notifyTitle = `New Review for ${bk.name}`;
      } else if (interactionType === 'band_performance' && targetType === 'band') {
        const [[gig]] = await conn.execute(
          `SELECT cg.*, b.owner_user_id, b.band_name, cf.owner_user_id AS cafeOwnerId
           FROM cafe_gigs cg
           INNER JOIN bands b ON b.id = cg.band_id
           INNER JOIN cafes cf ON cf.id = cg.cafe_id
           WHERE cg.id = ? AND cg.band_id = ? LIMIT 1`,
          [interactionId, targetId]
        );
        if (!gig || gig.event_status !== 'completed') {
          throw new ApiError(403, 'Bands can only be reviewed after a completed performance', 'INTERACTION_NOT_COMPLETED');
        }
        const [[attended]] = await conn.execute(
          `SELECT id FROM cafe_table_bookings WHERE cafe_gig_id = ? AND user_id = ? AND booking_status = 'completed' LIMIT 1`,
          [interactionId, reviewerUserId]
        );
        if (!attended && Number(gig.cafeOwnerId) !== Number(reviewerUserId)) {
          throw new ApiError(403, 'Only verified attendees or host café can review this performance', 'NOT_AUTHORIZED');
        }
        revieweeUserId = Number(gig.owner_user_id);
        notifyTitle = `New Performance Review for ${gig.band_name}`;
      } else {
        throw new ApiError(400, 'Invalid targetType / interactionType combination', 'VALIDATION_ERROR');
      }

      // Duplicate check
      const [[dup]] = await conn.execute(
        `SELECT id FROM reviews
         WHERE reviewer_user_id = ? AND interaction_type = ? AND interaction_id = ? AND target_type = ? AND target_id = ?
         LIMIT 1`,
        [reviewerUserId, interactionType, interactionId, targetType, targetId]
      );
      if (dup) {
        throw new ApiError(409, 'You have already reviewed this completed interaction', 'DUPLICATE_REVIEW');
      }

      const [res] = await conn.execute(
        `INSERT INTO reviews (reviewer_user_id, reviewee_user_id, target_type, target_id, interaction_type, interaction_id, rating, review_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [reviewerUserId, revieweeUserId, targetType, targetId, interactionType, interactionId, numericRating, reviewText || null]
      );

      // Recompute average rating from valid reviews
      const [[agg]] = await conn.execute(
        `SELECT ROUND(AVG(rating), 2) AS avgRating, COUNT(*) AS cnt
         FROM reviews WHERE target_type = ? AND target_id = ?`,
        [targetType, targetId]
      );
      const avg = Number(agg.avgRating || 0);
      const cnt = Number(agg.cnt || 0);

      if (targetType === 'musician') {
        await conn.execute(`UPDATE musician_profiles SET average_rating = ?, review_count = ? WHERE user_id = ?`, [avg, cnt, targetId]);
      } else if (targetType === 'studio') {
        await conn.execute(`UPDATE studios SET average_rating = ?, review_count = ? WHERE id = ?`, [avg, cnt, targetId]);
      } else if (targetType === 'tutor') {
        await conn.execute(`UPDATE tutor_profiles SET average_rating = ?, review_count = ? WHERE id = ?`, [avg, cnt, targetId]);
      } else if (targetType === 'cafe') {
        await conn.execute(`UPDATE cafes SET average_rating = ?, review_count = ? WHERE id = ?`, [avg, cnt, targetId]);
      } else if (targetType === 'band') {
        await conn.execute(`UPDATE bands SET average_rating = ?, review_count = ? WHERE id = ?`, [avg, cnt, targetId]);
        await conn.execute(
          `INSERT IGNORE INTO band_ratings (band_id, reviewer_user_id, rating, review, completed_performance_id)
           VALUES (?, ?, ?, ?, ?)`,
          [targetId, reviewerUserId, numericRating, reviewText || null, interactionId]
        );
      }

      if (revieweeUserId) {
        await notificationService.notify(
          {
            userId: revieweeUserId,
            type: 'review_received',
            title: notifyTitle,
            message: `Received a ${numericRating}★ review.`,
            relatedEntityType: targetType,
            relatedEntityId: targetId,
          },
          conn
        );
      }

      return { id: Number(res.insertId), averageRating: avg, reviewCount: cnt };
    });
  },

  async listForTarget(targetType, targetId) {
    const [rows] = await pool.execute(
      `SELECT r.id, r.rating, r.review_text AS reviewText, r.interaction_type AS interactionType,
              r.created_at AS createdAt, u.full_name AS reviewerName, u.username AS reviewerUsername
       FROM reviews r
       INNER JOIN users u ON u.id = r.reviewer_user_id
       WHERE r.target_type = ? AND r.target_id = ?
       ORDER BY r.created_at DESC`,
      [targetType, targetId]
    );
    return rows.map((r) => ({ ...r, id: Number(r.id), rating: Number(r.rating) }));
  },
};
