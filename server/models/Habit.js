import mongoose from 'mongoose';

const habitSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 500, default: '' },
  category: { type: String, enum: ['Health', 'Study', 'Fitness', 'Mindfulness', 'Productivity', 'Other'], default: 'Other' },
  color: { type: String, match: /^#[0-9a-fA-F]{6}$/, default: '#6366f1' },
  icon: { type: String, maxlength: 12, default: '✨' },
  frequency: {
    type: { type: String, enum: ['daily', 'custom'], default: 'daily' },
    days: { type: [{ type: Number, min: 0, max: 6 }], default: [0, 1, 2, 3, 4, 5, 6] }
  },
  startDate: { type: String, required: true },
  reminderTime: { type: String, default: '' },
  isArchived: { type: Boolean, default: false },
  currentStreak: { type: Number, default: 0 },
  longestStreak: { type: Number, default: 0 }
}, { timestamps: true });

habitSchema.index({ user: 1, isArchived: 1 });
export default mongoose.model('Habit', habitSchema);
