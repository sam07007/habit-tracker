import cron from 'node-cron';
import User from '../models/User.js';
import Habit from '../models/Habit.js';
import CheckIn from '../models/CheckIn.js';
import { formatInTimeZone } from '../utils/time.js';
import { sendEmail } from '../utils/sendEmail.js';
import { isScheduled } from '../utils/streakCalculator.js';

export function startReminderCron() {
  let running = false;
  return cron.schedule('* * * * *', async () => {
    if (running) return;
    running = true;
    try {
      const users = await User.find({}).select('email name timezone').lean();
      const now = new Date();
      for (const user of users) {
        const parts = new Intl.DateTimeFormat('en-GB', {
          timeZone: user.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
        }).formatToParts(now);
        const localTime = `${parts.find(part => part.type === 'hour').value}:${parts.find(part => part.type === 'minute').value}`;
        const today = formatInTimeZone(now, user.timezone);
        const habits = (await Habit.find({ user: user._id, isArchived: false, reminderTime: localTime }).lean())
          .filter(habit => habit.startDate <= today && isScheduled(today, habit.frequency));
        const completed = await CheckIn.find({ user: user._id, date: today, habit: { $in: habits.map(habit => habit._id) } }).distinct('habit');
        const completeSet = new Set(completed.map(String));
        for (const habit of habits.filter(item => !completeSet.has(String(item._id)))) {
          await sendEmail({
            to: user.email,
            subject: `A gentle reminder: ${habit.name}`,
            text: `Hi ${user.name}, it's time for your habit: ${habit.name}.`,
            html: `<p>Hi ${user.name}, it's time for your habit: <strong>${habit.name}</strong>.</p>`
          });
        }
      }
    } catch (error) {
      console.error('Reminder job failed:', error);
    } finally {
      running = false;
    }
  }, { timezone: 'UTC' });
}
