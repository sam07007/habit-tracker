import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import useHabits from '../hooks/useHabits';
import HabitModal from '../components/habits/HabitModal';
import HabitCard from '../components/habits/HabitCard';
import Modal from '../components/common/Modal';
import api, { getErrorMessage } from '../services/api';

const categoryOptions = ['all', 'Health', 'Study', 'Fitness', 'Mindfulness', 'Productivity', 'Other'];

export default function Habits() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState('active');
  const { habits, loading, error, refresh } = useHabits({ search, category, status });
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const refreshCallback = useCallback(() => refresh(), [refresh]);
  useEffect(() => {
    const open = () => { setEditing(null); setModal(true); };
    window.addEventListener('habitflow:new-habit', open);
    return () => window.removeEventListener('habitflow:new-habit', open);
  }, []);
  const remove = async () => {
    try {
      await api.delete(`/habits/${deleting._id}`);
      setDeleting(null);
      toast.success('Habit deleted');
      refresh();
    } catch (requestError) {
      toast.error(getErrorMessage(requestError));
    }
  };

  return (
    <div className="page-content">
      <div className="page-topline"><div><span className="eyebrow">YOUR COLLECTION</span><h1>Your habits</h1></div><button className="button button-primary desktop-add" onClick={() => { setEditing(null); setModal(true); }}>＋ New habit <kbd>N</kbd></button></div>
      <div className="filters-panel">
        <label className="search-field"><span aria-hidden="true">⌕</span><input aria-label="Search habits" placeholder="Search habits" value={search} onChange={event => setSearch(event.target.value)} /><kbd>/</kbd></label>
        <label className="filter-label"><span className="sr-only">Category</span><select value={category} onChange={event => setCategory(event.target.value)}>{categoryOptions.map(item => <option key={item} value={item}>{item === 'all' ? 'All categories' : item}</option>)}</select></label>
        <div className="segmented status-tabs" aria-label="Filter by status">
          <button className={status === 'active' ? 'selected' : ''} onClick={() => setStatus('active')}>Active</button>
          <button className={status === 'archived' ? 'selected' : ''} onClick={() => setStatus('archived')}>Archived</button>
          <button className={status === 'all' ? 'selected' : ''} onClick={() => setStatus('all')}>All</button>
        </div>
      </div>
      {loading ? <div className="habit-grid">{[1, 2, 3].map(item => <div className="skeleton habit-skeleton" key={item} />)}</div>
        : error ? <div className="section-empty error-state">{error}<button className="button button-quiet" onClick={refresh}>Try again</button></div>
          : habits.length ? <div className="habit-grid">{habits.map(habit => <div key={habit._id} className="habit-management-card">
            <HabitCard habit={habit} onChanged={refreshCallback} onEdit={item => { setEditing(item); setModal(true); }} onDelete={setDeleting} />
            <button className="archive-button" onClick={async () => {
              try {
                await api.patch(`/habits/${habit._id}/archive`, { isArchived: !habit.isArchived });
                toast.success(habit.isArchived ? 'Habit restored' : 'Habit archived');
                refresh();
              } catch (requestError) { toast.error(getErrorMessage(requestError)); }
            }}>{habit.isArchived ? '↗ Restore habit' : '↓ Archive habit'}</button>
          </div>)}</div>
            : <div className="empty-state"><div className="empty-illustration">🪴</div><h3>No habits found</h3><p>Try changing your filters, or create a new habit.</p><button className="button button-primary" onClick={() => { setEditing(null); setModal(true); }}>Create a habit</button></div>}
      <button className="floating-add" aria-label="Create a new habit" onClick={() => { setEditing(null); setModal(true); }}>＋</button>
      {modal && <HabitModal habit={editing} onClose={() => setModal(false)} onSaved={refresh} />}
      {deleting && <Modal title="Delete this habit?" onClose={() => setDeleting(null)}><p className="confirm-copy">“{deleting.name}” and its check-in history will be permanently deleted.</p><div className="form-actions"><button className="button button-quiet" onClick={() => setDeleting(null)}>Keep habit</button><button className="button button-danger" onClick={remove}>Delete habit</button></div></Modal>}
    </div>
  );
}
