import mongoose from 'mongoose';

const checkInSchema = new mongoose.Schema({
  habit: { type: mongoose.Schema.Types.ObjectId, ref: 'Habit', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  date: { type: String, required: true },
  note: { type: String, trim: true, maxlength: 500, default: '' }
}, { timestamps: true });

checkInSchema.index({ habit: 1, date: 1 }, { unique: true });
checkInSchema.index({ user: 1, date: 1 });
export default mongoose.model('CheckIn', checkInSchema);
