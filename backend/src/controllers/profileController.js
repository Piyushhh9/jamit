import { profileModel } from '../models/profileModel.js';
import { userModel } from '../models/userModel.js';
import { ApiError } from '../utils/apiError.js';

export const profileController = {
  async getMyProfile(req, res, next) {
    try {
      const profile = await profileModel.getFullProfileByUserId(req.user.id, { includePrivate: true });
      if (!profile) {
        throw new ApiError(404, 'Profile not found', 'PROFILE_NOT_FOUND');
      }
      return res.json({ success: true, data: { profile } });
    } catch (error) {
      next(error);
    }
  },

  async updateMyProfile(req, res, next) {
    try {
      const payload = req.body || {};

      if (payload.fullName !== undefined && String(payload.fullName).trim().length < 2) {
        throw new ApiError(400, 'Full name must be at least 2 characters', 'VALIDATION_ERROR');
      }

      const validSkillLevels = new Set(['Beginner', 'Intermediate', 'Advanced', 'Professional']);
      if (payload.skillLevel && !validSkillLevels.has(payload.skillLevel)) {
        throw new ApiError(400, 'Invalid skill level', 'VALIDATION_ERROR');
      }

      const validVisibility = new Set(['public', 'musicians_only', 'private']);
      if (payload.profileVisibility && !validVisibility.has(payload.profileVisibility)) {
        throw new ApiError(400, 'Invalid profile visibility preference', 'VALIDATION_ERROR');
      }

      if (payload.expectedContributionMin !== undefined && payload.expectedContributionMax !== undefined) {
        if (
          payload.expectedContributionMin !== null &&
          payload.expectedContributionMax !== null &&
          payload.expectedContributionMin !== '' &&
          payload.expectedContributionMax !== '' &&
          Number(payload.expectedContributionMin) > Number(payload.expectedContributionMax)
        ) {
          throw new ApiError(400, 'Minimum expected contribution cannot exceed maximum', 'VALIDATION_ERROR');
        }
      }

      if (payload.specializations && Array.isArray(payload.specializations)) {
        const seen = new Set();
        for (const spec of payload.specializations) {
          if (!spec?.instrumentId) {
            throw new ApiError(400, 'Each specialization must select an instrument', 'VALIDATION_ERROR');
          }
          const key = Number(spec.instrumentId);
          if (seen.has(key)) {
            throw new ApiError(400, 'Duplicate instruments are not allowed in specializations', 'VALIDATION_ERROR');
          }
          seen.add(key);
          if (Number(spec.experienceYears) < 0 || Number(spec.experienceYears) > 70) {
            throw new ApiError(400, 'Instrument experience years must be between 0 and 70', 'VALIDATION_ERROR');
          }
        }
      }

      await profileModel.updateProfile(req.user.id, payload);
      const profile = await profileModel.refreshCompletionStatus(req.user.id);
      const updatedUser = await userModel.findById(req.user.id);

      return res.json({
        success: true,
        message: profile.completion.isComplete
          ? 'Profile updated and complete!'
          : 'Profile saved. You can complete optional details anytime.',
        data: {
          profile,
          user: userModel.toSafeUser(updatedUser),
        },
      });
    } catch (error) {
      next(error);
    }
  },

  async listMusicians(req, res, next) {
    try {
      const { search, instrumentId, genreId, skillLevel, areaId, page, limit } = req.query;
      const musicians = await profileModel.listPublicMusicians({
        search,
        instrumentId,
        genreId,
        skillLevel,
        areaId,
        page,
        limit,
      });
      return res.json({ success: true, data: { musicians } });
    } catch (error) {
      next(error);
    }
  },

  async getPublicMusicianProfile(req, res, next) {
    try {
      const key = String(req.params.idOrUsername || '').trim();
      const user = /^\d+$/.test(key)
        ? await userModel.findById(Number(key))
        : await userModel.findByUsername(key.replace(/^@/, ''));

      if (!user) {
        throw new ApiError(404, 'Musician profile not found', 'MUSICIAN_NOT_FOUND');
      }

      const isSelf = req.user && Number(req.user.id) === Number(user.id);
      const profile = await profileModel.getFullProfileByUserId(user.id, { includePrivate: isSelf });

      if (!profile) {
        throw new ApiError(404, 'Musician profile not found', 'MUSICIAN_NOT_FOUND');
      }

      if (!isSelf && profile.profileVisibility === 'private') {
        throw new ApiError(403, 'This musician profile is set to private', 'PROFILE_PRIVATE');
      }
      if (!isSelf && profile.profileVisibility === 'musicians_only' && !req.user) {
        throw new ApiError(401, 'Sign in to view musicians-only profiles', 'AUTH_REQUIRED');
      }

      return res.json({ success: true, data: { musician: profile } });
    } catch (error) {
      next(error);
    }
  },
};
