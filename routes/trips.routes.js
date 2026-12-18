import { Router } from 'express';
import {
  listPage,
  newPage,
  showPage,
  editPage,
  createAction,
  updateAction,
  deleteAction,
} from '../controllers/trips.controller.js';
import { validate } from '../middlewares/validate.js';
import { createLoadItem } from '../middlewares/load-item.js';
import {
  tripsService,
  tripValidationSchema,
  TRIP_STATUSES,
} from '../services/trips.service.js';

const router = Router();
const loadItem = createLoadItem(tripsService);

function attachCreateView(req, res, next) {
  req.validationView = {
    template: 'trips/form',
    data: {
      title: 'New Trip — Travel Planner',
      mode: 'create',
      action: '/trips',
      statuses: TRIP_STATUSES,
    },
  };
  next();
}

function attachEditView(req, res, next) {
  req.validationView = {
    template: 'trips/form',
    data: {
      title: `Edit ${req.item.title} — Travel Planner`,
      mode: 'edit',
      action: `/trips/${req.item.id}`,
      statuses: TRIP_STATUSES,
    },
  };
  next();
}

router.get('/', listPage);
router.get('/new', newPage);
router.post('/', attachCreateView, validate(tripValidationSchema), createAction);
router.get('/:id', loadItem, showPage);
router.get('/:id/edit', loadItem, editPage);
router.post('/:id', loadItem, attachEditView, validate(tripValidationSchema), updateAction);
router.post('/:id/delete', loadItem, deleteAction);

export default router;
