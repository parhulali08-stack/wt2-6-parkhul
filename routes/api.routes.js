import { Router } from 'express';
import { listApi, getOneApi } from '../controllers/trips.controller.js';
import { calculateApi } from '../controllers/calculator.controller.js';
import { createLoadItem } from '../middlewares/load-item.js';
import { tripsService } from '../services/trips.service.js';

const router = Router();
const loadItem = createLoadItem(tripsService);

router.get('/trips', listApi);
router.get('/trips/:id', loadItem, getOneApi);
router.get('/calculate', calculateApi);

export default router;
