import { useState } from 'react';
import toast from 'react-hot-toast';
import { today } from '../../utils/dates';
import api, { getErrorMessage } from '../../services/api';
import Modal from '../common/Modal';
import useAuth from '../../hooks/useAuth';

const categories = ['Health', 'Study', 'Fitness', 'Mindfulness', 'Productivity', 'Other'];
const initialForm = {
  name: '', description: '', category: 'Health', color: '#6366f1', icon: '✨',
  frequency: { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] },
  startDate: today(), reminderTime: ''
};

export default function HabitModal({ habit, onClose, onSaved }) {
  const { user } = useAuth();
  const [form, setForm] = useState(() => habit ? {
    ...initialForm, ...habit, frequency: habit.frequency || initialForm.frequency,
    startDate: habit.startDate || today(user?.timezone), reminderTime: habit.reminderTime || ''
  } : { ...initialForm, startDate: today(user?.timezone) });
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const toggleDay = day => {
    const days = form.frequency.days.includes(day)
      ? form.frequency.days.filter(value => value !== day)
      : [...form.frequency.days, day].sort();
    set('frequency', { type: 'custom', days });
  };
  const submit = async event => {
    event.preventDefault();
    if (!form.name.trim()) return toast.error('Give your habit a name');
    if (form.frequency.type === 'custom' && !form.frequency.days.length) return toast.error('Choose at least one weekday');
    setSaving(true);
    try {
      const payload = { ...form, name: form.name.trim(), startDate: form.startDate || today() };
      const { data } = habit
        ? await api.put(`/habits/${habit._id || habit.id}`, payload)
        : await api.post('/habits', payload);
      if (data.data.newBadge) toast.success('Badge unlocked: First steps 🌱');
      else toast.success(habit ? 'Habit updated' : 'Habit created');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={habit ? 'Edit habit' : 'Create a habit'} onClose={onClose} wide>
      <form className="form-grid" onSubmit={submit}>
        <label className="field full-field">Habit name
          <input autoFocus maxLength="80" value={form.name} onChange={event => set('name', event.target.value)} placeholder="e.g. Drink more water" required />
        </label>
        <label className="field full-field">Description <span className="muted">(optional)</span>
          <textarea maxLength="500" rows="2" value={form.description} onChange={event => set('description', event.target.value)} placeholder="What does this habit mean to you?" />
        </label>
        <label className="field">Category
          <select value={form.category} onChange={event => set('category', event.target.value)}>
            {categories.map(category => <option key={category}>{category}</option>)}
          </select>
        </label>
        <label className="field">Icon
          <input value={form.icon} maxLength="12" onChange={event => set('icon', event.target.value)} aria-label="Habit emoji icon" />
        </label>
        <label className="field">Accent color
          <input className="color-input" type="color" value={form.color} onChange={event => set('color', event.target.value)} />
        </label>
        <label className="field">Start date
          <input type="date" max={today()} value={form.startDate} onChange={event => set('startDate', event.target.value)} required />
        </label>
        <fieldset className="field full-field schedule-picker">
          <legend>Schedule</legend>
          <div className="segmented">
            <button type="button" className={form.frequency.type === 'daily' ? 'selected' : ''} onClick={() => set('frequency', { type: 'daily', days: [0, 1, 2, 3, 4, 5, 6] })}>Every day</button>
            <button type="button" className={form.frequency.type === 'custom' ? 'selected' : ''} onClick={() => set('frequency', { type: 'custom', days: form.frequency.days.length < 7 ? form.frequency.days : [1, 2, 3, 4, 5] })}>Choose days</button>
          </div>
          {form.frequency.type === 'custom' && (
            <div className="weekday-list" role="group" aria-label="Choose scheduled weekdays">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                <button type="button" key={day} aria-pressed={form.frequency.days.includes(index)} className={form.frequency.days.includes(index) ? 'selected' : ''} onClick={() => toggleDay(index)}>{day}</button>
              ))}
            </div>
          )}
        </fieldset>
        <label className="field full-field">Daily reminder <span className="muted">(optional)</span>
          <input type="time" value={form.reminderTime} onChange={event => set('reminderTime', event.target.value)} />
        </label>
        <div className="form-actions full-field">
          <button type="button" className="button button-quiet" onClick={onClose}>Cancel</button>
          <button className="button button-primary" disabled={saving}>{saving ? 'Saving…' : habit ? 'Save changes' : 'Create habit'}</button>
        </div>
      </form>
    </Modal>
  );
}
