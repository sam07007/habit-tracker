import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';

function ChartCard({ title, subtitle, children }) {
  return <section className="chart-card"><div className="chart-heading"><div><h2>{title}</h2><p>{subtitle}</p></div></div><div className="chart-area">{children}</div></section>;
}

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get('/stats/overview').then(response => setData(response.data.data)).catch(error => toast.error(getErrorMessage(error))).finally(() => setLoading(false));
  }, []);
  if (loading) return <div className="page-content"><div className="skeleton analytics-skeleton" /></div>;
  if (!data) return <div className="page-content"><div className="section-empty">Analytics couldn’t load. Please refresh and try again.</div></div>;
  const chartColor = 'var(--brand)';
  return (
    <div className="page-content">
      <div className="page-topline"><div><span className="eyebrow">A LOOK BACK</span><h1>Your progress</h1><p className="page-subtitle">Every check-in is a vote for the person you want to become.</p></div></div>
      <div className="stats-grid">
        <article className="stat-card"><span className="stat-icon lavender">↗</span><small>Completion rate</small><strong>{data.completionRate}%</strong><span>Across scheduled days</span></article>
        <article className="stat-card"><span className="stat-icon peach">✦</span><small>Total check-ins</small><strong>{data.totalCheckins}</strong><span>One day at a time</span></article>
        <article className="stat-card"><span className="stat-icon mint">◎</span><small>Best day</small><strong className="stat-word">{data.bestDay || '—'}</strong><span>{data.bestDay ? `You’re strongest on ${data.bestDay}s` : 'Your next check-in starts a pattern'}</span></article>
        <article className="stat-card"><span className="stat-icon blue">♧</span><small>Habits in progress</small><strong>{data.habits.length}</strong><span>Active habits</span></article>
      </div>
      <div className="chart-grid">
        <ChartCard title="This week" subtitle="Check-ins across all habits">
          <ResponsiveContainer width="100%" height="100%"><BarChart data={data.weekly} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} /><Tooltip /><Bar dataKey="completed" name="Check-ins" fill={chartColor} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Month by month" subtitle="Your check-in momentum">
          <ResponsiveContainer width="100%" height="100%"><LineChart data={data.monthly} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} /><YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: 'var(--text-muted)', fontSize: 12 }} /><Tooltip /><Line type="monotone" dataKey="completed" name="Check-ins" stroke={chartColor} strokeWidth={3} dot={{ fill: chartColor, r: 4 }} activeDot={{ r: 6 }} /></LineChart></ResponsiveContainer>
        </ChartCard>
      </div>
      <div className="insight-grid">
        <div className="insight-card best-insight"><span aria-hidden="true">🏆</span><div><small>YOUR STRONGEST HABIT</small><strong>{data.bestHabit?.name || 'Keep showing up'}</strong><p>{data.bestHabit ? `${data.bestHabit.rate}% completion over the last 30 days` : 'Your progress will show here as you check in.'}</p></div></div>
        <div className="insight-card"><span aria-hidden="true">🌱</span><div><small>ROOM TO GROW</small><strong>{data.weakestHabit?.name || 'You’re off to a great start'}</strong><p>{data.weakestHabit ? `${data.weakestHabit.rate}% completion over the last 30 days` : 'Create a habit to begin your journey.'}</p></div></div>
      </div>
      <section className="habit-rank-list"><div className="section-heading"><div><h2>Habit breakdown</h2><p>Completion rate over the last 30 days</p></div></div>
        {data.habits.length ? data.habits.map(habit => <Link key={habit._id} to={`/habits/${habit._id}`} className="rank-row"><span className="rank-icon">{habit.icon}</span><span className="rank-name">{habit.name}</span><span className="rank-bar"><i style={{ width: `${habit.completionRate}%`, background: habit.color }} /></span><strong>{habit.completionRate}%</strong></Link>) : <div className="section-empty">Your habit breakdown will appear here.</div>}
      </section>
    </div>
  );
}
