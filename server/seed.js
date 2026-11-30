import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './models/User.js';
import Habit from './models/Habit.js';
import CheckIn from './models/CheckIn.js';
import { addDays, todayForTimezone } from './utils/dates.js';

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required');
  await mongoose.connect(process.env.MONGODB_URI);
  const email = 'demo@habitflow.app';
  let user = await User.findOne({ email }).select('+password');
  if (!user) {
    user = await User.create({
      name: 'Alex Morgan',
      email,
      password: await bcrypt.hash('HabitFlowDemo1', 12),
      timezone: 'America/New_York'
    });
  }
  if (!user.badges.some(badge => badge.key === 'first-habit')) {
    user.badges.push({ key: 'first-habit' });
    await user.save();
  }
  await Habit.deleteMany({ user: user._id });
  const today = todayForTimezone(user.timezone);
  const habits = await Habit.insertMany([
    { user: user._id, name: 'Morning run', description: 'Get outside and move', category: 'Fitness', color: '#f97316', icon: '🏃', frequency: { type: 'custom', days: [1, 2, 3, 4, 5] }, startDate: addDays(today, -70), reminderTime: '07:00' },
    { user: user._id, name: 'Read for 20 minutes', category: 'Study', color: '#6366f1', icon: '📚', frequency: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] }, startDate: addDays(today, -120) },
    { user: user._id, name: 'Mindful breathing', category: 'Mindfulness', color: '#14b8a6', icon: '🧘', frequency: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] }, startDate: addDays(today, -35) }
  ]);
  await CheckIn.deleteMany({ user: user._id });
  const records = [];
  for (const [index, habit] of habits.entries()) {
    for (let offset = index; offset < 42; offset += index === 0 ? 2 : 1) {
      const date = addDays(today, -offset);
      if (habit.frequency.type === 'daily' || habit.frequency.days.includes(new Date(`${date}T00:00:00.000Z`).getUTCDay())) {
        records.push({ habit: habit._id, user: user._id, date, note: offset === 0 ? 'Demo check-in' : '' });
      }
    }
  }
  await CheckIn.insertMany(records, { ordered: false });
  console.log(`Seeded demo account: ${email} / HabitFlowDemo1`);
  await mongoose.disconnect();
}

seed().catch(async error => {
  console.error(error);
  await mongoose.disconnect();
  process.exitCode = 1;
});
