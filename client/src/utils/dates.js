import { format, subDays } from 'date-fns';

export const localDate = (date = new Date()) => format(date, 'yyyy-MM-dd');
export const today = (timezone = Intl.DateTimeFormat().resolvedOptions().timeZone) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
};
export const dateDaysAgo = (days, from = new Date()) => localDate(subDays(from, days));
export const addDateDays = (date, amount) => {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
};
export const weekdayNumber = date => new Date(`${date}T00:00:00`).getDay();
export const isHabitScheduled = (habit, date) =>
  habit.frequency?.type !== 'custom' || habit.frequency.days?.includes(weekdayNumber(date));
