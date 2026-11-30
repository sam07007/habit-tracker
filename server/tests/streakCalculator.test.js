import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateStreaks, getCompletionRate } from '../utils/streakCalculator.js';
import { formatInTimeZone } from '../utils/time.js';

const daily = { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] };

test('a missed scheduled day breaks the current streak', () => {
  const result = calculateStreaks({
    dates: ['2026-03-01', '2026-03-02', '2026-03-04'],
    frequency: daily, startDate: '2026-03-01', today: '2026-03-04'
  });
  assert.deepEqual(result, { currentStreak: 1, longestStreak: 2 });
});

test('non-scheduled weekdays do not break a custom-schedule streak', () => {
  const result = calculateStreaks({
    dates: ['2026-03-02', '2026-03-03', '2026-03-05'],
    frequency: { type: 'custom', days: [1, 2, 4] },
    startDate: '2026-03-02', today: '2026-03-05'
  });
  assert.equal(result.currentStreak, 3);
  assert.equal(result.longestStreak, 3);
});

test('current streak respects the user timezone when the local date changes', () => {
  const instant = new Date('2026-03-02T01:00:00.000Z');
  const losAngelesToday = formatInTimeZone(instant, 'America/Los_Angeles');
  const tokyoToday = formatInTimeZone(instant, 'Asia/Tokyo');
  const dates = ['2026-03-02'];
  assert.equal(calculateStreaks({
    dates, frequency: daily, startDate: '2026-03-01', today: losAngelesToday
  }).currentStreak, 0);
  assert.equal(calculateStreaks({
    dates, frequency: daily, startDate: '2026-03-01', today: tokyoToday
  }).currentStreak, 1);
});

test('completion rate only counts scheduled dates in the requested period', () => {
  const result = getCompletionRate({
    dates: ['2026-03-02', '2026-03-03'],
    frequency: { type: 'custom', days: [1, 2] },
    startDate: '2026-03-01', today: '2026-03-04', windowDays: 7
  });
  assert.deepEqual(result, { rate: 100, completed: 2, scheduled: 2 });
});

test('long histories are calculated without scanning every calendar day', () => {
  const result = calculateStreaks({
    dates: ['1900-01-01', '2026-03-01', '2026-03-02'],
    frequency: daily, startDate: '1900-01-01', today: '2026-03-02'
  });
  assert.deepEqual(result, { currentStreak: 2, longestStreak: 2 });
  assert.equal(getCompletionRate({
    dates: ['2026-03-01', '2026-03-02'],
    frequency: daily, startDate: '1900-01-01', today: '2026-03-02'
  }).completed, 2);
});
