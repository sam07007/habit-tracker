import { Router } from 'express';
import { param } from 'express-validator';
import { exportCsv, habitStats, overview } from '../controllers/statsController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);
router.get('/overview', overview);
router.get('/habit/:id', [param('id').isMongoId()], validate, habitStats);
router.get('/export/csv', exportCsv);
export default router;
