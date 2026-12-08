import { pool } from '../config/database.js';

export const notificationModel = {
  async create(
    { userId, type, title, message, relatedEntityType = null, relatedEntityId = null },
    conn = pool
  ) {
    const [result] = await conn.execute(
      `INSERT INTO notifications
        (user_id, notification_type, title, message, related_entity_type, related_entity_id, is_read)
       VALUES (?, ?, ?, ?, ?, ?, 0)`,
      [userId, type, title, message, relatedEntityType, relatedEntityId]
    );
    return Number(result.insertId);
  },

  async logDelivery({ notificationId, channel, deliveryStatus, providerReference = null }, conn = pool) {
    await conn.execute(
      `INSERT INTO notification_delivery_logs (notification_id, channel, delivery_status, provider_reference)
       VALUES (?, ?, ?, ?)`,
      [notificationId, channel, deliveryStatus, providerReference]
    );
  },

  async listForUser(userId, { limit = 30, offset = 0, unreadOnly = false } = {}) {
    const whereUnread = unreadOnly ? 'AND is_read = 0' : '';
    const [rows] = await pool.execute(
      `SELECT id, notification_type AS type, title, message, related_entity_type AS relatedEntityType,
              related_entity_id AS relatedEntityId, is_read AS isRead, read_at AS readAt, created_at AS createdAt
       FROM notifications
       WHERE user_id = ? ${whereUnread}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`,
      [userId, Number(limit), Number(offset)]
    );

    const [[countRow]] = await pool.execute(
      `SELECT COUNT(*) AS unreadCount FROM notifications WHERE user_id = ? AND is_read = 0`,
      [userId]
    );

    return {
      items: rows.map((r) => ({
        ...r,
        id: Number(r.id),
        relatedEntityId: r.relatedEntityId ? Number(r.relatedEntityId) : null,
        isRead: Boolean(r.isRead),
      })),
      unreadCount: Number(countRow?.unreadCount || 0),
    };
  },

  async markRead(notificationId, userId) {
    const [result] = await pool.execute(
      `UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP WHERE id = ? AND user_id = ?`,
      [notificationId, userId]
    );
    return result.affectedRows > 0;
  },

  async markAllRead(userId) {
    const [result] = await pool.execute(
      `UPDATE notifications SET is_read = 1, read_at = CURRENT_TIMESTAMP WHERE user_id = ? AND is_read = 0`,
      [userId]
    );
    return result.affectedRows;
  },
};
