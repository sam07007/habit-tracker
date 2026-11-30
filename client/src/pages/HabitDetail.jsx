import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { format, subMonths } from 'date-fns';
import CalendarHeatmap from 'react-calendar-heatmap';
import 'react-calendar-heatmap/dist/styles.css';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import HabitModal from '../components/habits/HabitModal';
import Modal from '../components/common/Modal';

export default function HabitDetail() {
  const { id } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get(`/stats/habit/${id}`);
      setDetail(data.data);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { refresh(); }, [refresh]);
  const values = useMemo(() => detail?.heatmap || [], [detail]);
  if (loading) return <div className="page-content"><div className="skeleton detail-skeleton" /></div>;
  if (!detail) return <div className="page-content"><div className="section-empty">Habit not found. <Link to="/habits">Back to habits</Link></div></div>;

  const { habit, stats } = detail;
  const erase = async () => {
    try {
      await api.delete(`/habits/${habit._id}`);
      toast.success('Habit deleted');
      window.location.assign('/habits');
    } catch (error) { toast.error(getErrorMessage(error)); }
  };
  const tooltip = value => value?.date ? `${value.date}: ${value.count ? 'Completed' : 'No check-in'}` : 'No check-in';
  return (
    <div className="page-content detail-page">
      <Link to="/habits" className="back-link">← All habits</Link>
      <section className="detail-hero" style={{ '--habit-color': habit.color }}>
        <div className="detail-title-wrap"><span className="detail-icon">{habit.icon}</span><div><span className="eyebrow">{habit.category}</span><h1>{habit.name}</h1><p>{habit.description || `${habit.frequency.type === 'daily' ? 'Every day' : 'Custom schedule'} · Started ${habit.startDate}`}</p></div></div>
        <div className="detail-actions"><button className="button button-quiet" onClick={() => setEditing(true)}>Edit habit</button><button className="button button-quiet danger-text" onClick={() => setDeleting(true)}>Delete</button></div>
      </section>
      <div className="stats-grid detail-stats">
        <article className="stat-card"><span className="stat-icon peach">🔥</span><small>Current streak</small><strong>{stats.currentStreak}</strong><span>Scheduled days in a row</span></article>
        <article className="stat-card"><span className="stat-icon lavender">🏆</span><small>Longest streak</small><strong>{stats.longestStreak}</strong><span>Your personal best</span></article>
        <article className="stat-card"><span className="stat-icon mint">◷</span><small>Completion rate</small><strong>{stats.completionRate.thirtyDays}%</strong><span>Last 30 days</span></article>
        <article className="stat-card"><span className="stat-icon blue">✓</span><small>Total check-ins</small><strong>{stats.totalCheckins}</strong><span>Since you started</span></article>
      </div>
      <section className="chart-card heatmap-card">
        <div className="chart-heading"><div><h2>Your consistency</h2><p>Each square is a day in the last 12 months</p></div></div>
        <div className="heatmap-scroll">
          <CalendarHeatmap startDate={subMonths(new Date(), 12)} endDate={new Date()} values={values} classForValue={value => !value?.count ? 'color-empty' : `color-scale-${Math.min(value.count, 4)}`} titleForValue={tooltip} showWeekdayLabels />
        </div>
        <div className="heatmap-legend"><span>Less</span>{[0, 1, 2, 3].map(value => <i key={value} className={`color-scale-${value}`} />)}<span>More</span></div>
      </section>
      <div className="chart-grid">
        <section className="chart-card"><div className="chart-heading"><div><h2>Weekly check-ins</h2><p>Your last 12 weeks</p></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={detail.weekly} margin={{ left: -20, right: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} /><Tooltip /><Bar dataKey="completed" name="Check-ins" fill={habit.color} radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></section>
        <section className="chart-card"><div className="chart-heading"><div><h2>Monthly rhythm</h2><p>Check-ins over the last 12 months</p></div></div><div className="chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={detail.monthly} margin={{ left: -20, right: 4 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 10 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="completed" name="Check-ins" stroke={habit.color} strokeWidth={3} dot={false} /></LineChart></ResponsiveContainer></div></section>
      </div>
      <section className="history-card"><div className="section-heading"><div><h2>Check-in history</h2><p>Your recent moments of consistency</p></div></div>
        {detail.checkins.length ? <div className="history-list">{detail.checkins.slice(0, 30).map(item => <article className="history-row" key={item._id}><span className="history-check">✓</span><strong>{format(new Date(`${item.date}T12:00:00`), 'EEE, MMM d, yyyy')}</strong><span>{item.note || 'Habit completed'}</span></article>)}</div> : <div className="section-empty">Your first check-in will show up here.</div>}
      </section>
      {editing && <HabitModal habit={habit} onClose={() => setEditing(false)} onSaved={refresh} />}
      {deleting && <Modal title="Delete this habit?" onClose={() => setDeleting(false)}><p className="confirm-copy">“{habit.name}” and its check-in history will be permanently deleted.</p><div className="form-actions"><button className="button button-quiet" onClick={() => setDeleting(false)}>Keep habit</button><button className="button button-danger" onClick={erase}>Delete habit</button></div></Modal>}
    </div>
  );
}
