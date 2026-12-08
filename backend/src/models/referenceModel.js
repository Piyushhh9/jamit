import { pool } from '../config/database.js';
import { ApiError } from '../utils/apiError.js';

export const referenceModel = {
  async getCities() {
    const [rows] = await pool.query(
      `SELECT id, city_name AS name, slug, state, country,
              is_active AS isActive, is_coming_soon AS isComingSoon
       FROM cities
       ORDER BY is_active DESC, id ASC`
    );
    return rows.map((c) => ({
      ...c,
      id: Number(c.id),
      isActive: Boolean(c.isActive),
      isComingSoon: Boolean(c.isComingSoon),
    }));
  },

  async getCityByIdOrSlug(cityIdOrSlug) {
    if (!cityIdOrSlug) {
      const [rows] = await pool.query(
        `SELECT id, city_name AS name, slug, state, country, is_active, is_coming_soon
         FROM cities WHERE is_active = 1 ORDER BY id ASC LIMIT 1`
      );
      return rows[0] || null;
    }
    const isNumeric = /^\d+$/.test(String(cityIdOrSlug));
    const [rows] = await pool.execute(
      `SELECT id, city_name AS name, slug, state, country, is_active, is_coming_soon
       FROM cities
       WHERE ${isNumeric ? 'id = ?' : 'LOWER(slug) = LOWER(?) OR LOWER(city_name) = LOWER(?)'}
       LIMIT 1`,
      isNumeric ? [Number(cityIdOrSlug)] : [String(cityIdOrSlug), String(cityIdOrSlug)]
    );
    return rows[0] || null;
  },

  async assertActiveCity(cityIdOrSlug, conn = pool) {
    if (!cityIdOrSlug) {
      const [rows] = await conn.query(
        `SELECT id, city_name AS name, slug, state, country, is_active, is_coming_soon
         FROM cities WHERE is_active = 1 ORDER BY id ASC LIMIT 1`
      );
      if (!rows[0]) {
        throw new ApiError(400, 'No operational city is configured', 'CITY_UNAVAILABLE');
      }
      return rows[0];
    }

    const isNumeric = /^\d+$/.test(String(cityIdOrSlug));
    const [rows] = await conn.execute(
      `SELECT id, city_name AS name, slug, state, country, is_active, is_coming_soon
       FROM cities
       WHERE ${isNumeric ? 'id = ?' : 'LOWER(slug) = LOWER(?) OR LOWER(city_name) = LOWER(?)'}
       LIMIT 1`,
      isNumeric ? [Number(cityIdOrSlug)] : [String(cityIdOrSlug), String(cityIdOrSlug)]
    );
    const city = rows[0];
    if (!city) {
      throw new ApiError(400, 'Selected city was not found', 'INVALID_CITY');
    }
    if (!city.is_active || city.is_coming_soon) {
      throw new ApiError(
        403,
        `Jammit is currently live only in Pune. ${city.name} is coming soon!`,
        'CITY_NOT_OPERATIONAL',
        { cityName: city.name, activeCity: 'Pune' }
      );
    }
    return city;
  },

  async getAreas(cityIdOrSlug = null) {
    let sql = `
      SELECT a.id, a.city_id AS cityId, a.area_name AS name,
             a.latitude, a.longitude, c.city_name AS cityName, c.slug AS citySlug
      FROM areas a
      INNER JOIN cities c ON c.id = a.city_id
    `;
    const params = [];
    if (cityIdOrSlug) {
      const isNumeric = /^\d+$/.test(String(cityIdOrSlug));
      sql += isNumeric ? ' WHERE a.city_id = ?' : ' WHERE LOWER(c.slug) = LOWER(?) OR LOWER(c.city_name) = LOWER(?)';
      if (isNumeric) params.push(Number(cityIdOrSlug));
      else params.push(String(cityIdOrSlug), String(cityIdOrSlug));
    }
    sql += ' ORDER BY a.area_name ASC';
    const [rows] = await pool.execute(sql, params);
    return rows.map((r) => ({
      ...r,
      id: Number(r.id),
      cityId: Number(r.cityId),
      latitude: r.latitude !== null ? Number(r.latitude) : null,
      longitude: r.longitude !== null ? Number(r.longitude) : null,
    }));
  },

  async getInstruments() {
    const [rows] = await pool.query(
      `SELECT id, instrument_name AS name, category, icon FROM instruments ORDER BY id ASC`
    );
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  },

  async getGenres() {
    const [rows] = await pool.query(
      `SELECT id, genre_name AS name FROM genres ORDER BY genre_name ASC`
    );
    return rows.map((r) => ({ ...r, id: Number(r.id) }));
  },

  async getPlatformSettings() {
    const [rows] = await pool.query(`SELECT setting_key, setting_value FROM platform_settings`);
    return Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]));
  },

  async getSetting(key, fallback = null) {
    const [rows] = await pool.execute(
      `SELECT setting_value FROM platform_settings WHERE setting_key = ? LIMIT 1`,
      [key]
    );
    return rows[0] ? rows[0].setting_value : fallback;
  },
};
