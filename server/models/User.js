import mongoose from 'mongoose';

const badgeSchema = new mongoose.Schema({
  key: { type: String, required: true },
  unlockedAt: { type: Date, default: Date.now }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  timezone: { type: String, default: 'UTC' },
  theme: { type: String, enum: ['light', 'dark', 'system'], default: 'system' },
  badges: { type: [badgeSchema], default: [] },
  resetPasswordToken: { type: String, select: false },
  resetPasswordExpire: { type: Date, select: false }
}, { timestamps: true });

export default mongoose.model('User', userSchema);
