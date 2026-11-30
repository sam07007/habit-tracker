import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import asyncHandler from './asyncHandler.js';

export const protect = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.habitflow_token ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
  if (!token) {
    const error = new Error('Authentication required');
    error.statusCode = 401;
    throw error;
  }
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    const error = new Error('Invalid or expired session');
    error.statusCode = 401;
    throw error;
  }
  const user = await User.findById(decoded.id);
  if (!user) {
    const error = new Error('Account not found');
    error.statusCode = 401;
    throw error;
  }
  req.user = user;
  next();
});
