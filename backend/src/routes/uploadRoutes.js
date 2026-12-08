import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { Router } from 'express';
import { env } from '../config/env.js';
import { pool } from '../config/database.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { ApiError } from '../utils/apiError.js';

fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, env.UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '') || '.bin';
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
    cb(null, unique);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.MAX_UPLOAD_SIZE_MB * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new ApiError(400, 'Unsupported file type. Allowed: images, mp4/webm videos, mp3/wav/ogg audio.', 'INVALID_FILE_TYPE'));
    }
    cb(null, true);
  },
});

export const uploadRoutes = Router();

uploadRoutes.post('/', authenticate, upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, 'No file uploaded', 'FILE_REQUIRED');
    }
    const fileUrl = `/uploads/${req.file.filename}`;
    const [result] = await pool.execute(
      `INSERT INTO media_uploads (uploaded_by_user_id, file_url, file_type, file_size, storage_provider)
       VALUES (?, ?, ?, ?, 'local')`,
      [req.user.id, fileUrl, req.file.mimetype, req.file.size]
    );

    return res.status(201).json({
      success: true,
      data: {
        id: Number(result.insertId),
        fileUrl,
        fileType: req.file.mimetype,
        fileSize: req.file.size,
      },
    });
  } catch (error) {
    next(error);
  }
});
