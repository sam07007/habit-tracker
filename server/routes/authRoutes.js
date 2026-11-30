import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { body, param } from 'express-validator';
import { forgotPassword, login, logout, me, register, resetPassword } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false });
const emailRule = body('email').isEmail().withMessage('Enter a valid email address').normalizeEmail();
const passwordRule = body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters').matches(/[a-z]/).withMessage('Password must include a lowercase letter').matches(/[A-Z]/).withMessage('Password must include an uppercase letter').matches(/\d/).withMessage('Password must include a number');

router.post('/register', authLimiter, [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 80 }),
  emailRule, passwordRule, body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match'),
  body('timezone').optional().isString().trim().custom(value => {
    try { new Intl.DateTimeFormat('en-US', { timeZone: value }); return true; }
    catch { return false; }
  }).withMessage('Please provide a valid timezone')
], validate, register);
router.post('/login', authLimiter, [emailRule, body('password').notEmpty()], validate, login);
router.post('/logout', logout);
router.post('/forgot-password', authLimiter, [emailRule], validate, forgotPassword);
router.put('/reset-password/:token', authLimiter, [
  param('token').isHexadecimal().isLength({ min: 64, max: 64 }), passwordRule,
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
], validate, resetPassword);
router.get('/me', protect, me);
export default router;
