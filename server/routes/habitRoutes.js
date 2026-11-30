import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  archiveHabit, createCheckin, createHabit, deleteCheckin, deleteHabit, getHabit,
  listCheckins, listHabits, updateHabit
} from '../controllers/habitController.js';
import { protect } from '../middleware/auth.js';
import { dateParam, validate } from '../middleware/validate.js';

const router = Router();
const categories = ['Health', 'Study', 'Fitness', 'Mindfulness', 'Productivity', 'Other'];
const habitRules = [
  body('name').optional().trim().notEmpty().withMessage('Habit name cannot be blank').isLength({ max: 80 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('category').optional().isIn(categories),
  body('color').optional().matches(/^#[0-9a-fA-F]{6}$/),
  body('icon').optional().isString().trim().isLength({ max: 12 }),
  body('frequency.type').optional().isIn(['daily', 'custom']),
  body('frequency.days').optional().isArray({ min: 1, max: 7 }).bail().custom(days => new Set(days).size === days.length).withMessage('Weekdays must not be repeated'),
  body('frequency.days.*').optional().isInt({ min: 0, max: 6 }),
  body('frequency').optional().custom(frequency => frequency.type !== 'custom' || (Array.isArray(frequency.days) && frequency.days.length > 0)).withMessage('Choose at least one weekday for a custom schedule'),
  body('startDate').optional().custom(dateParam).withMessage('Start date must be YYYY-MM-DD'),
  body('reminderTime').optional({ values: 'falsy' }).matches(/^([01]\d|2[0-3]):[0-5]\d$/)
];
router.use(protect);
router.get('/', [query('status').optional().isIn(['active', 'archived', 'all']), query('search').optional().trim().isLength({ max: 80 }), query('category').optional().isIn([...categories, 'all'])], validate, listHabits);
router.post('/', [body('name').trim().notEmpty().withMessage('Habit name is required').isLength({ max: 80 }), ...habitRules.filter(rule => rule !== habitRules[0]), body('startDate').custom(dateParam).withMessage('Start date must be YYYY-MM-DD')], validate, createHabit);
router.get('/:id', [param('id').isMongoId()], validate, getHabit);
router.put('/:id', [param('id').isMongoId(), ...habitRules.map(rule => rule)], validate, updateHabit);
router.delete('/:id', [param('id').isMongoId()], validate, deleteHabit);
router.patch('/:id/archive', [param('id').isMongoId(), body('isArchived').optional().isBoolean()], validate, archiveHabit);
router.get('/:id/checkins', [
  param('id').isMongoId(),
  query('from').optional().custom(dateParam).withMessage('from must be YYYY-MM-DD'),
  query('to').optional().custom(dateParam).withMessage('to must be YYYY-MM-DD')
], validate, listCheckins);
router.post('/:id/checkins', [
  param('id').isMongoId(),
  body('date').optional().custom(dateParam).withMessage('Date must be YYYY-MM-DD'),
  body('note').optional().trim().isLength({ max: 500 })
], validate, createCheckin);
router.delete('/:id/checkins/:date', [param('id').isMongoId(), param('date').custom(dateParam).withMessage('Date must be YYYY-MM-DD')], validate, deleteCheckin);
export default router;
