import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Habit from '../models/Habit.js';
import CheckIn from '../models/CheckIn.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { isValidTimezone } from '../utils/dates.js';

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, timezone, theme } = req.body;
  if (timezone && !isValidTimezone(timezone)) {
    const error = new Error('Please provide a valid timezone');
    error.statusCode = 400;
    throw error;
  }
  if (name !== undefined) req.user.name = name;
  if (timezone !== undefined) req.user.timezone = timezone;
  if (theme !== undefined) req.user.theme = theme;
  await req.user.save();
  res.json({ success: true, data: { user: req.user }, message: 'Profile updated' });
});

export const updatePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select('+password');
  if (!(await bcrypt.compare(req.body.currentPassword, user.password))) {
    const error = new Error('Current password is incorrect');
    error.statusCode = 400;
    throw error;
  }
  user.password = await bcrypt.hash(req.body.password, 12);
  await user.save();
  res.json({ success: true, data: null, message: 'Password changed' });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const habits = await Habit.find({ user: req.user.id }).select('_id').lean();
  await CheckIn.deleteMany({ user: req.user.id });
  await Habit.deleteMany({ user: req.user.id });
  await User.deleteOne({ _id: req.user.id });
  res.clearCookie('habitflow_token', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    ...(process.env.COOKIE_DOMAIN ? { domain: process.env.COOKIE_DOMAIN } : {}),
    path: '/'
  });
  res.json({ success: true, data: { deletedHabits: habits.length }, message: 'Account deleted' });
});
