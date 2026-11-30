import Habit from '../models/Habit.js';
import CheckIn from '../models/CheckIn.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { addDays, getWeekday, todayForTimezone } from '../utils/dates.js';
import { calculateStreaks, getCompletionRate, isScheduled } from '../utils/streakCalculator.js';
import { getHabitStats } from '../utils/habitStats.js';

const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const monthKey = date => date.slice(0, 7);
const monthKeyOffset = (today, offset) => {
  const date = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
};

export const overview = asyncHandler(async (req, res) => {
  const today = todayForTimezone(req.user.timezone);
  const habits = await Habit.find({ user: req.user.id, isArchived: false }).sort({ createdAt: -1 }).lean();
  const checkins = await CheckIn.find({ user: req.user.id, habit: { $in: habits.map(habit => habit._id) }, date: { $lte: today } }).select('habit date').lean();
  const byHabit = new Map(habits.map(habit => [String(habit._id), []]));
  for (const checkin of checkins) byHabit.get(String(checkin.habit))?.push(checkin.date);

  let scheduledTotal = 0;
  let completeTotal = 0;
  let dueToday = 0;
  let completedToday = 0;
  const summaries = habits.map(habit => {
    const dates = byHabit.get(String(habit._id)) || [];
    const streak = calculateStreaks({ dates, frequency: habit.frequency, startDate: habit.startDate, today });
    const completion = getCompletionRate({ dates, frequency: habit.frequency, startDate: habit.startDate, today, windowDays: 30 });
    const isDue = habit.startDate <= today && isScheduled(today, habit.frequency);
    scheduledTotal += completion.scheduled;
    completeTotal += completion.completed;
    if (isDue) {
      dueToday += 1;
      if (dates.includes(today)) completedToday += 1;
    }
    return { ...habit, ...streak, today, completedToday: dates.includes(today), scheduledToday: isDue, totalCheckins: dates.length, completionRate: completion.rate };
  });

  const completionRate = scheduledTotal ? Math.round((completeTotal / scheduledTotal) * 100) : 0;
  const ranked = summaries.filter(item => item.totalCheckins || item.completionRate);
  const bestHabit = ranked.length ? ranked.reduce((best, item) => item.completionRate > best.completionRate ? item : best) : null;
  const weakestHabit = ranked.length ? ranked.reduce((weak, item) => item.completionRate < weak.completionRate ? item : weak) : null;
  const weekdayCounts = Array(7).fill(0);
  for (const checkin of checkins) weekdayCounts[getWeekday(checkin.date)] += 1;
  const bestDayIndex = weekdayCounts.indexOf(Math.max(...weekdayCounts));
  const week = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index - 6);
    const completed = checkins.filter(item => item.date === date).length;
    return { date, label: weekDays[getWeekday(date)].slice(0, 3), completed };
  });
  const months = Array.from({ length: 6 }, (_, index) => monthKeyOffset(today, index - 5));
  const monthly = months.map(month => ({
    month,
    completed: checkins.filter(item => monthKey(item.date) === month).length
  }));
  const dueHabits = summaries.filter(item => item.scheduledToday);
  res.json({
    success: true,
    data: {
      today,
      progress: { completed: completedToday, total: dueToday, rate: dueToday ? Math.round(completedToday / dueToday * 100) : 0 },
      completionRate,
      totalCheckins: checkins.length,
      habits: summaries,
      dueHabits,
      completedHabits: dueHabits.filter(item => item.completedToday),
      notScheduledHabits: summaries.filter(item => !item.scheduledToday),
      bestHabit: bestHabit ? { id: bestHabit._id, name: bestHabit.name, rate: bestHabit.completionRate } : null,
      weakestHabit: weakestHabit ? { id: weakestHabit._id, name: weakestHabit.name, rate: weakestHabit.completionRate } : null,
      bestDay: checkins.length ? weekDays[bestDayIndex] : null,
      weekly: week,
      monthly
    },
    message: 'Overview loaded'
  });
});

export const habitStats = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user.id });
  if (!habit) {
    const error = new Error('Habit not found');
    error.statusCode = 404;
    throw error;
  }
  const today = todayForTimezone(req.user.timezone);
  const checkins = await CheckIn.find({ habit: habit._id, user: req.user.id }).sort({ date: -1 }).lean();
  const dates = checkins.filter(item => item.date <= today).map(item => item.date);
  const stats = await getHabitStats(habit, req.user.timezone);
  const start = addDays(today, -364);
  const daily = new Map(dates.filter(date => date >= start).map(date => [date, 1]));
  const weekly = Array.from({ length: 12 }, (_, index) => {
    const end = addDays(today, -(11 - index) * 7);
    const from = addDays(end, -6);
    return { week: `${from.slice(5)}–${end.slice(5)}`, completed: dates.filter(date => date >= from && date <= end).length };
  });
  const monthly = Array.from({ length: 12 }, (_, index) => {
    const month = monthKeyOffset(today, index - 11);
    return { month, completed: dates.filter(date => monthKey(date) === month).length };
  });
  res.json({
    success: true,
    data: {
      habit,
      stats,
      checkins,
      heatmap: Array.from(daily, ([date, count]) => ({ date, count })),
      weekly,
      monthly
    },
    message: 'Habit analytics loaded'
  });
});

function csvEscape(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

export const exportCsv = asyncHandler(async (req, res) => {
  const habits = await Habit.find({ user: req.user.id }).sort({ createdAt: 1 }).lean();
  const checkins = await CheckIn.find({ user: req.user.id }).sort({ date: 1 }).lean();
  const names = new Map(habits.map(habit => [String(habit._id), habit.name]));
  const lines = [
    ['Habit', 'Date', 'Note', 'Category'].map(csvEscape).join(','),
    ...checkins.map(item => {
      const habit = habits.find(value => String(value._id) === String(item.habit));
      return [names.get(String(item.habit)), item.date, item.note, habit?.category].map(csvEscape).join(',');
    })
  ];
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="habitflow-export.csv"');
  res.send(lines.join('\r\n'));
});
