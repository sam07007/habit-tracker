import { useCallback, useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import useAuth from '../hooks/useAuth';
import HabitModal from '../components/habits/HabitModal';
import HabitCard from '../components/habits/HabitCard';
import ProgressRing from '../components/common/ProgressRing';
import Modal from '../components/common/Modal';

function SkeletonCards() {
  return <div className="habit-grid">{[1, 2, 3].map(item => <div className="skeleton habit-skeleton" key={item} />)}</div>;
}

function EmptyState({ onAdd }) {
  return (
    <div className="empty-state">
      <div className="empty-illustration" aria-hidden="true">🌤️</div>
      <h3>A fresh start, whenever you’re ready</h3>
      <p>Choose one small habit and make it part of your day.</p>
      <button className="button button-primary" onClick={onAdd}>Create your first habit</button>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [habitModal, setHabitModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [celebrate, setCelebrate] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get('/stats/overview');
      setOverview(data.data);
      setLoading(false);
    } catch (error) {
      toast.error(getErrorMessage(error));
      setLoading(false);
    }
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    const open = () => { setEditing(null); setHabitModal(true); };
    window.addEventListener('habitflow:new-habit', open);
    return () => window.removeEventListener('habitflow:new-habit', open);
  }, []);
  useEffect(() => {
    if (overview?.progress?.total && overview.progress.completed === overview.progress.total) {
      setCelebrate(true);
      const timer = setTimeout(() => setCelebrate(false), 2200);
      return () => clearTimeout(timer);
    }
  }, [overview?.progress?.completed, overview?.progress?.total]);
  const add = () => { setEditing(null); setHabitModal(true); };
  const edit = habit => { setEditing(habit); setHabitModal(true); };
  const remove = async () => {
    try {
      await api.delete(`/habits/${deleting._id}`);
      toast.success('Habit deleted');
      setDeleting(null);
      refresh();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };
  const dueIncomplete = overview?.dueHabits?.filter(habit => !habit.completedToday) || [];
  const completed = overview?.completedHabits || [];
  const unscheduled = overview?.notScheduledHabits || [];

  return (
    <div className="page-content dashboard-page">
      {celebrate && <div className="celebration" aria-hidden="true">{Array.from({ length: 28 }, (_, index) => <i key={index} style={{ left: `${(index * 37) % 100}%`, backgroundColor: `hsl(${(index * 31) % 360}, 80%, 62%)`, animationDelay: `${index * 25}ms` }} />)}</div>}
      <div className="page-topline"><span className="eyebrow">{format(parseISO(`${overview?.today || format(new Date(), 'yyyy-MM-dd')}T12:00:00`), 'EEEE, MMMM d')}</span><button className="button button-primary desktop-add" onClick={add}><span>＋</span> New habit <kbd>N</kbd></button></div>
      <section className="welcome-panel">
        <div className="welcome-copy">
          <span className="eyebrow">YOUR DAILY RHYTHM</span>
          <h1>Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]} <span aria-hidden="true">✦</span></h1>
          <p>Progress is made in the little things you do every day.</p>
        </div>
        <div className="daily-progress"><ProgressRing completed={overview?.progress?.completed} total={overview?.progress?.total} /><div><strong>{overview?.progress?.completed || 0} of {overview?.progress?.total || 0}</strong><span>habits done today</span></div></div>
      </section>

      {loading ? <SkeletonCards /> : !overview?.habits?.length ? <EmptyState onAdd={add} /> : (
        <div className="dashboard-sections">
          <section className="habit-section">
            <div className="section-heading"><div><h2>Due today <span className="count-bubble">{dueIncomplete.length}</span></h2><p>One small win at a time</p></div></div>
            {dueIncomplete.length ? <div className="habit-grid">{dueIncomplete.map(habit => <HabitCard key={habit._id} habit={habit} onChanged={refresh} onEdit={edit} onDelete={setDeleting} />)}</div> : <div className="section-empty">All caught up — every scheduled habit is done. ✨</div>}
          </section>
          <section className="habit-section">
            <div className="section-heading"><div><h2>Completed today <span className="count-bubble">{completed.length}</span></h2><p>Look at you showing up</p></div></div>
            {completed.length ? <div className="habit-grid">{completed.map(habit => <HabitCard key={habit._id} habit={habit} onChanged={refresh} onEdit={edit} onDelete={setDeleting} />)}</div> : <div className="section-empty">Your first check-in is waiting whenever you’re ready.</div>}
          </section>
          {unscheduled.length > 0 && <section className="habit-section">
            <div className="section-heading"><div><h2>Not scheduled today <span className="count-bubble">{unscheduled.length}</span></h2><p>These can wait until their next scheduled day</p></div></div>
            <div className="habit-grid">{unscheduled.map(habit => <HabitCard key={habit._id} habit={habit} onChanged={refresh} onEdit={edit} onDelete={setDeleting} />)}</div>
          </section>}
          {overview.progress.total > 0 && overview.progress.completed === overview.progress.total && <div className="all-done-banner">🎉 <span><strong>That’s everything for today!</strong><small>Celebrate the consistency you’re building.</small></span></div>}
        </div>
      )}

      <button className="floating-add" onClick={add} aria-label="Create a new habit">＋</button>
      {habitModal && <HabitModal habit={editing} onClose={() => setHabitModal(false)} onSaved={refresh} />}
      {deleting && <Modal title="Delete this habit?" onClose={() => setDeleting(null)}>
        <p className="confirm-copy">“{deleting.name}” and its check-in history will be permanently deleted.</p>
        <div className="form-actions"><button className="button button-quiet" onClick={() => setDeleting(null)}>Keep habit</button><button className="button button-danger" onClick={remove}>Delete habit</button></div>
      </Modal>}
    </div>
  );
}
