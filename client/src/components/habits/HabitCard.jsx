import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { addDateDays } from '../../utils/dates';

export default function HabitCard({ habit, onChanged, onEdit, onDelete }) {
  const [note, setNote] = useState('');
  const [backfillDate, setBackfillDate] = useState(() => addDateDays(habit.today || new Intl.DateTimeFormat('en-CA').format(new Date()), -1));
  const [busy, setBusy] = useState(false);
  const mark = async date => {
    setBusy(true);
    try {
      if (!date && habit.completedToday) {
        await api.delete(`/habits/${habit._id}/checkins/${habit.today || new Intl.DateTimeFormat('en-CA').format(new Date())}`);
        toast.success('Today’s check-in undone');
      } else {
        const { data } = await api.post(`/habits/${habit._id}/checkins`, { ...(date ? { date } : {}), note });
        for (const badge of data.data.newBadges || []) toast.success(`Badge unlocked: ${badge.key.replaceAll('-', ' ')} 🎉`);
        if (!data.data.newBadges?.length) toast.success('Nice work — check-in saved!');
        setNote('');
      }
      onChanged();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const streak = habit.currentStreak || 0;
  return (
    <article className={`habit-card ${habit.completedToday ? 'is-complete' : ''}`} style={{ '--habit-color': habit.color || '#6366f1' }}>
      <div className="habit-card-top">
        <span className="habit-icon" aria-hidden="true">{habit.icon || '✨'}</span>
        <div className="habit-actions">
          <button className="tiny-action" aria-label={`Edit ${habit.name}`} onClick={() => onEdit(habit)}>•••</button>
          <div className="action-menu">
            <button onClick={() => onEdit(habit)}>Edit</button>
            <button onClick={() => onDelete(habit)}>Delete</button>
          </div>
        </div>
      </div>
      <Link to={`/habits/${habit._id}`} className="habit-title-link"><h3>{habit.name}</h3></Link>
      <p className="habit-description">{habit.description || `${habit.category} · ${habit.frequency?.type === 'daily' ? 'Every day' : 'Custom schedule'}`}</p>
      <div className="habit-meta">
        <span className="streak-pill" title="Current streak"><span aria-hidden="true">🔥</span> {streak} day{streak === 1 ? '' : 's'}</span>
        <span>{habit.totalCheckins || 0} check-ins</span>
      </div>
      {!habit.completedToday && habit.scheduledToday !== false && (
        <input className="checkin-note" aria-label={`Optional note for ${habit.name}`} placeholder="Add a note (optional)" value={note} onChange={event => setNote(event.target.value)} maxLength="500" />
      )}
      <button className={`check-button ${habit.completedToday ? 'checked' : ''}`} onClick={() => mark()} disabled={busy || (habit.scheduledToday === false && !habit.completedToday)}>
        <span aria-hidden="true">{habit.completedToday ? '✓' : '+'}</span>
        {habit.completedToday ? 'Done today' : habit.scheduledToday === false ? 'Not scheduled' : 'Mark as done'}
      </button>
      <details className="backfill-control">
        <summary>Missed a day?</summary>
        <div className="backfill-form">
          <input type="date" aria-label={`Choose a missed date for ${habit.name}`} min={addDateDays(habit.today, -7)} max={addDateDays(habit.today, -1)} value={backfillDate} onChange={event => setBackfillDate(event.target.value)} />
          <button type="button" className="backfill-button" disabled={busy || !backfillDate} onClick={() => mark(backfillDate)}>Add</button>
        </div>
      </details>
    </article>
  );
}
