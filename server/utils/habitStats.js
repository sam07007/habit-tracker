import CheckIn from '../models/CheckIn.js';
import { calculateStreaks, getCompletionRate } from './streakCalculator.js';
import { todayForTimezone } from './dates.js';

export async function getHabitStats(habit, timezone) {
  const today = todayForTimezone(timezone);
  const checkins = await CheckIn.find({ habit: habit._id, date: { $lte: today } }).select('date').lean();
  const dates = checkins.map(item => item.date);
  const streaks = calculateStreaks({ dates, frequency: habit.frequency, startDate: habit.startDate, today });
  const sevenDays = getCompletionRate({ dates, frequency: habit.frequency, startDate: habit.startDate, today, windowDays: 7 });
  const thirtyDays = getCompletionRate({ dates, frequency: habit.frequency, startDate: habit.startDate, today, windowDays: 30 });
  const allTime = getCompletionRate({ dates, frequency: habit.frequency, startDate: habit.startDate, today });
  return {
    currentStreak: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    totalCheckins: dates.length,
    completionRate: { sevenDays: sevenDays.rate, thirtyDays: thirtyDays.rate, allTime: allTime.rate }
  };
}

export async function updateHabitStreak(habit, timezone) {
  const stats = await getHabitStats(habit, timezone);
  habit.currentStreak = stats.currentStreak;
  habit.longestStreak = stats.longestStreak;
  await habit.save();
  return stats;
}
