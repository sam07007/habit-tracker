import Habit from '../models/Habit.js';
import CheckIn from '../models/CheckIn.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { addDays, todayForTimezone } from '../utils/dates.js';
import { calculateStreaks, getCompletionRate, isScheduled } from '../utils/streakCalculator.js';
import { getHabitStats, updateHabitStreak } from '../utils/habitStats.js';

const habitFields = ['name', 'description', 'category', 'color', 'icon', 'frequency', 'startDate', 'reminderTime'];
const pickHabit = body => Object.fromEntries(habitFields.filter(key => body[key] !== undefined).map(key => [key, body[key]]));
const findOwnedHabit = async (id, userId) => {
  const habit = await Habit.findOne({ _id: id, user: userId });
  if (!habit) {
    const error = new Error('Habit not found');
    error.statusCode = 404;
    throw error;
  }
  return habit;
};

export const listHabits = asyncHandler(async (req, res) => {
  const filter = { user: req.user.id };
  if (req.query.status === 'archived') filter.isArchived = true;
  else if (req.query.status === 'active' || !req.query.status) filter.isArchived = false;
  if (req.query.category && req.query.category !== 'all') filter.category = req.query.category;
  if (req.query.search) filter.name = { $regex: req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const habits = await Habit.find(filter).sort({ createdAt: -1 }).lean();
  const today = todayForTimezone(req.user.timezone);
  const checkins = habits.length ? await CheckIn.find({
    habit: { $in: habits.map(habit => habit._id) },
    user: req.user.id,
    date: { $lte: today }
  }).select('habit date').lean() : [];
  const datesByHabit = new Map(habits.map(habit => [String(habit._id), []]));
  for (const checkin of checkins) datesByHabit.get(String(checkin.habit))?.push(checkin.date);
  const data = await Promise.all(habits.map(async habit => {
    const dates = datesByHabit.get(String(habit._id)) || [];
    const streaks = calculateStreaks({ dates, frequency: habit.frequency, startDate: habit.startDate, today });
    return {
      ...habit,
      ...streaks,
      today,
      completedToday: dates.includes(today),
      scheduledToday: isScheduled(today, habit.frequency) && habit.startDate <= today,
      totalCheckins: dates.length
    };
  }));
  res.json({ success: true, data: { habits: data }, message: 'Habits loaded' });
});

export const createHabit = asyncHandler(async (req, res) => {
  const today = todayForTimezone(req.user.timezone);
  const payload = pickHabit(req.body);
  if (payload.startDate > today) {
    const error = new Error('Start date cannot be in the future');
    error.statusCode = 400;
    throw error;
  }
  const habit = await Habit.create({ ...payload, user: req.user.id });
  let newBadge = null;
  if (!req.user.badges.some(badge => badge.key === 'first-habit')) {
    req.user.badges.push({ key: 'first-habit' });
    await req.user.save();
    newBadge = req.user.badges[req.user.badges.length - 1];
  }
  res.status(201).json({ success: true, data: { habit, newBadge }, message: 'Habit created' });
});

export const getHabit = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  const stats = await getHabitStats(habit, req.user.timezone);
  res.json({ success: true, data: { habit, stats }, message: 'Habit loaded' });
});

export const updateHabit = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  const changes = pickHabit(req.body);
  if (changes.startDate && changes.startDate > todayForTimezone(req.user.timezone)) {
    const error = new Error('Start date cannot be in the future');
    error.statusCode = 400;
    throw error;
  }
  Object.assign(habit, changes);
  await habit.save();
  await updateHabitStreak(habit, req.user.timezone);
  res.json({ success: true, data: { habit }, message: 'Habit updated' });
});

export const deleteHabit = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  await CheckIn.deleteMany({ habit: habit._id, user: req.user.id });
  await habit.deleteOne();
  res.json({ success: true, data: null, message: 'Habit deleted' });
});

export const archiveHabit = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  habit.isArchived = req.body.isArchived === undefined ? !habit.isArchived : req.body.isArchived;
  await habit.save();
  res.json({ success: true, data: { habit }, message: habit.isArchived ? 'Habit archived' : 'Habit restored' });
});

export const listCheckins = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  const query = { habit: habit._id, user: req.user.id };
  if (req.query.from || req.query.to) {
    query.date = {};
    if (req.query.from) query.date.$gte = req.query.from;
    if (req.query.to) query.date.$lte = req.query.to;
  }
  const checkins = await CheckIn.find(query).sort({ date: -1 }).lean();
  res.json({ success: true, data: { checkins }, message: 'Check-ins loaded' });
});

export const createCheckin = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  const today = todayForTimezone(req.user.timezone);
  const date = req.body.date || today;
  if (date > today) {
    const error = new Error('Future check-ins are not allowed');
    error.statusCode = 400;
    throw error;
  }
  if (date < addDays(today, -7)) {
    const error = new Error('Back-filling is limited to the past 7 days');
    error.statusCode = 400;
    throw error;
  }
  if (date < habit.startDate || !isScheduled(date, habit.frequency)) {
    const error = new Error('This habit is not scheduled for that date');
    error.statusCode = 400;
    throw error;
  }
  const checkin = await CheckIn.create({ habit: habit._id, user: req.user.id, date, note: req.body.note || '' });
  const stats = await updateHabitStreak(habit, req.user.timezone);
  const newBadges = [];
  for (const [threshold, key] of [[7, 'streak-7'], [30, 'streak-30'], [100, 'streak-100'], [365, 'streak-365']]) {
    if (stats.longestStreak >= threshold && !req.user.badges.some(badge => badge.key === key)) {
      req.user.badges.push({ key });
      newBadges.push({ key, unlockedAt: new Date() });
    }
  }
  const week = getCompletionRate({ dates: (await CheckIn.find({ habit: habit._id, date: { $lte: today } }).distinct('date')), frequency: habit.frequency, startDate: habit.startDate, today, windowDays: 7 });
  if (habit.startDate <= addDays(today, -6) && week.rate === 100 && week.scheduled > 0 && !req.user.badges.some(badge => badge.key === 'perfect-week')) {
    req.user.badges.push({ key: 'perfect-week' });
    newBadges.push({ key: 'perfect-week', unlockedAt: new Date() });
  }
  if (newBadges.length) await req.user.save();
  res.status(201).json({ success: true, data: { checkin, stats, newBadges }, message: 'Check-in saved' });
});

export const deleteCheckin = asyncHandler(async (req, res) => {
  const habit = await findOwnedHabit(req.params.id, req.user.id);
  const checkin = await CheckIn.findOneAndDelete({ habit: habit._id, user: req.user.id, date: req.params.date });
  if (!checkin) {
    const error = new Error('Check-in not found');
    error.statusCode = 404;
    throw error;
  }
  const stats = await updateHabitStreak(habit, req.user.timezone);
  res.json({ success: true, data: { stats }, message: 'Check-in removed' });
});
