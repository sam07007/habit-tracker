import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { sendEmail } from '../utils/sendEmail.js';
import { isValidTimezone } from '../utils/dates.js';

const cookieName = 'habitflow_token';
const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/'
});
const clearCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
  path: '/'
});

function issueSession(user, res) {
  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.cookie(cookieName, token, cookieOptions());
}

const publicUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  timezone: user.timezone,
  theme: user.theme,
  badges: user.badges,
  createdAt: user.createdAt
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, timezone } = req.body;
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    timezone: timezone && isValidTimezone(timezone) ? timezone : 'UTC'
  });
  issueSession(user, res);
  res.status(201).json({ success: true, data: { user: publicUser(user) }, message: 'Account created' });
});

export const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+password');
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    const error = new Error('Email or password is incorrect');
    error.statusCode = 401;
    throw error;
  }
  issueSession(user, res);
  res.json({ success: true, data: { user: publicUser(user) }, message: 'Welcome back' });
});

export const logout = (req, res) => {
  res.clearCookie(cookieName, clearCookieOptions());
  res.json({ success: true, data: null, message: 'Signed out' });
};

export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: publicUser(req.user) }, message: 'Account loaded' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(token).digest('hex');
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    const link = `${process.env.CLIENT_URL}/reset-password/${token}`;
    try {
      await sendEmail({
        to: user.email,
        subject: 'Reset your HabitFlow password',
        text: `Use this link within 15 minutes to reset your password: ${link}`,
        html: `<p>Use this link within 15 minutes to reset your password:</p><p><a href="${link}">Reset password</a></p>`
      });
    } catch (error) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      throw error;
    }
  }
  res.json({ success: true, data: null, message: 'If that email is registered, a reset link has been sent' });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpire: { $gt: Date.now() }
  }).select('+password +resetPasswordToken +resetPasswordExpire');
  if (!user) {
    const error = new Error('Password reset link is invalid or expired');
    error.statusCode = 400;
    throw error;
  }
  user.password = await bcrypt.hash(req.body.password, 12);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpire = undefined;
  await user.save();
  issueSession(user, res);
  res.json({ success: true, data: { user: publicUser(user) }, message: 'Password updated' });
});
