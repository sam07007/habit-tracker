import { addDays, getWeekday } from './dates.js';

export function isScheduled(date, frequency) {
  return frequency?.type !== 'custom' || (frequency.days || []).includes(getWeekday(date));
}

function countScheduledDays(from, to, frequency) {
  if (from > to) return 0;
  const scheduledDays = frequency?.type === 'custom' ? [...new Set(frequency.days || [])] : [0, 1, 2, 3, 4, 5, 6];
  if (!scheduledDays.length) return 0;
  const start = new Date(`${from}T00:00:00.000Z`);
  const end = new Date(`${to}T00:00:00.000Z`);
  const totalDays = Math.floor((end - start) / 86400000) + 1;
  const fullWeeks = Math.floor(totalDays / 7);
  let count = fullWeeks * scheduledDays.length;
  const remainder = totalDays % 7;
  const firstDay = start.getUTCDay();
  for (let offset = 0; offset < remainder; offset += 1) {
    if (scheduledDays.includes((firstDay + offset) % 7)) count += 1;
  }
  return count;
}

/**
 * Counts completed scheduled dates backwards. Unscheduled dates are skipped;
 * a missing scheduled date ends the run. A run may end today or yesterday so
 * users don't lose a streak before their current-day check-in.
 */
export function calculateStreaks({ dates, frequency, startDate, today }) {
  const completed = new Set(dates);
  const days = frequency?.type === 'custom' ? frequency.days : [0, 1, 2, 3, 4, 5, 6];
  if (!days?.length) return { currentStreak: 0, longestStreak: 0 };

  let longestStreak = 0;
  let run = 0;
  let previousDate = null;
  const completedScheduledDates = [...completed]
    .filter(date => date >= startDate && date <= today && isScheduled(date, frequency))
    .sort();
  for (const date of completedScheduledDates) {
    run = previousDate && countScheduledDays(addDays(previousDate, 1), date, frequency) === 1
      ? run + 1
      : 1;
    longestStreak = Math.max(longestStreak, run);
    previousDate = date;
  }

  let currentStreak = 0;
  let checkDate = today;
  if (isScheduled(today, frequency) && !completed.has(today)) checkDate = addDays(today, -1);
  while (checkDate >= startDate) {
    if (isScheduled(checkDate, frequency)) {
      if (!completed.has(checkDate)) break;
      currentStreak += 1;
    }
    checkDate = addDays(checkDate, -1);
  }
  return { currentStreak, longestStreak };
}

export function getCompletionRate({ dates, frequency, startDate, today, windowDays }) {
  const lowerBound = windowDays ? addDays(today, -(windowDays - 1)) : startDate;
  const firstDay = lowerBound > startDate ? lowerBound : startDate;
  const scheduled = countScheduledDays(firstDay, today, frequency);
  const completed = new Set(dates);
  let done = 0;
  for (const day of completed) {
    if (day >= firstDay && day <= today && isScheduled(day, frequency)) done += 1;
  }
  return { rate: scheduled ? Math.round((done / scheduled) * 100) : 0, completed: done, scheduled };
}
