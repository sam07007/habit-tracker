import { formatInTimeZone } from './time.js';

export function todayForTimezone(timezone = 'UTC', now = new Date()) {
  return formatInTimeZone(now, timezone);
}

export function getWeekday(dateString) {
  return new Date(`${dateString}T00:00:00.000Z`).getUTCDay();
}

export function addDays(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function isValidTimezone(timezone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}
