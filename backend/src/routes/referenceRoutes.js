import { Router } from 'express';
import { referenceController } from '../controllers/referenceController.js';

export const referenceRoutes = Router();

referenceRoutes.get('/bootstrap', referenceController.getBootstrap);
referenceRoutes.get('/cities', referenceController.getCities);
referenceRoutes.get('/areas', referenceController.getAreas);
referenceRoutes.get('/instruments', referenceController.getInstruments);
referenceRoutes.get('/genres', referenceController.getGenres);
