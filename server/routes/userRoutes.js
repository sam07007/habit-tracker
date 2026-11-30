import { Router } from 'express';
import { body } from 'express-validator';
import { deleteAccount, updatePassword, updateProfile } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);
router.put('/profile', [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be blank').isLength({ max: 80 }),
  body('timezone').optional().isString().trim(),
  body('theme').optional().isIn(['light', 'dark', 'system'])
], validate, updateProfile);
router.put('/password', [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters').matches(/[a-z]/).matches(/[A-Z]/).matches(/\d/),
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
], validate, updatePassword);
router.delete('/', deleteAccount);
export default router;
