import { referenceModel } from '../models/referenceModel.js';
import { ApiError } from '../utils/apiError.js';

export async function requireActiveCity(req, _res, next) {
  try {
    const cityRef =
      req.body?.cityId ||
      req.body?.citySlug ||
      req.body?.city ||
      req.query?.cityId ||
      req.query?.citySlug ||
      'pune';
    req.activeCity = await referenceModel.assertActiveCity(cityRef);
    next();
  } catch (error) {
    if (error instanceof ApiError) return next(error);
    next(error);
  }
}
