import { Router } from 'express';
import { exportCsv } from '../controllers/statsController.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.get('/csv', protect, exportCsv);
export default router;
