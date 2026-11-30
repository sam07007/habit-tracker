import { useState } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import useAuth from '../hooks/useAuth';
import { badgeIcons, badgeNames } from '../utils/format';
import Modal from '../components/common/Modal';

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, timezone: user.timezone || 'UTC', theme: user.theme || 'system' });
  const [password, setPassword] = useState({ currentPassword: '', password: '', confirmPassword: '' });
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const saveProfile = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.put('/users/profile', profile);
      localStorage.setItem('habitflow-theme', profile.theme);
      setUser(data.data.user);
      toast.success('Profile saved');
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setBusy(false); }
  };
  const changePassword = async event => {
    event.preventDefault();
    if (password.password !== password.confirmPassword) return toast.error('Passwords do not match');
    try {
      await api.put('/users/password', password);
      setPassword({ currentPassword: '', password: '', confirmPassword: '' });
      toast.success('Password changed');
    } catch (error) { toast.error(getErrorMessage(error)); }
  };
  const exportData = async () => {
    try {
      const { data } = await api.get('/export/csv', { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'habitflow-export.csv';
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success('Your data is ready');
    } catch (error) { toast.error(getErrorMessage(error)); }
  };
  const deleteAccount = async () => {
    try {
      await api.delete('/users');
      await logout();
      window.location.assign('/login');
    } catch (error) { toast.error(getErrorMessage(error)); }
  };

  return (
    <div className="page-content profile-page">
      <div className="page-topline"><div><span className="eyebrow">YOUR SPACE</span><h1>Profile & settings</h1><p className="page-subtitle">Make HabitFlow feel like yours.</p></div></div>
      <div className="profile-layout">
        <div className="profile-main">
          <section className="settings-card">
            <div className="settings-card-heading"><div className="large-avatar">{user.name.slice(0, 1).toUpperCase()}</div><div><h2>{user.name}</h2><p>{user.email}</p></div></div>
            <form className="settings-form" onSubmit={saveProfile}>
              <label className="field">Display name<input value={profile.name} onChange={event => setProfile({ ...profile, name: event.target.value })} maxLength="80" required /></label>
              <label className="field">Timezone<input value={profile.timezone} onChange={event => setProfile({ ...profile, timezone: event.target.value })} placeholder="America/New_York" required /><small className="field-help">Use an IANA timezone, e.g. Europe/London.</small></label>
              <label className="field">Appearance<select value={profile.theme} onChange={event => setProfile({ ...profile, theme: event.target.value })}><option value="system">Match device</option><option value="light">Light</option><option value="dark">Dark</option></select></label>
              <button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
            </form>
          </section>
          <section className="settings-card">
            <div className="settings-title"><div><h2>Change password</h2><p>Keep your account safe with a strong password.</p></div><span className="settings-icon">⌑</span></div>
            <form className="settings-form" onSubmit={changePassword}>
              <label className="field">Current password<input type="password" autoComplete="current-password" value={password.currentPassword} onChange={event => setPassword({ ...password, currentPassword: event.target.value })} required /></label>
              <div className="form-grid"><label className="field">New password<input type="password" autoComplete="new-password" value={password.password} onChange={event => setPassword({ ...password, password: event.target.value })} minLength="8" required /></label><label className="field">Confirm password<input type="password" autoComplete="new-password" value={password.confirmPassword} onChange={event => setPassword({ ...password, confirmPassword: event.target.value })} required /></label></div>
              <button className="button button-quiet">Update password</button>
            </form>
          </section>
          <section className="settings-card">
            <div className="settings-title"><div><h2>Your data</h2><p>Take a copy of your check-in history whenever you need it.</p></div><span className="settings-icon">⇩</span></div>
            <button className="button button-quiet" onClick={exportData}>Download CSV export</button>
          </section>
          <section className="settings-card danger-zone">
            <div className="settings-title"><div><h2>Delete account</h2><p>This permanently removes your account, habits, and check-ins.</p></div></div>
            <button className="button button-danger-outline" onClick={() => setDeleting(true)}>Delete my account</button>
          </section>
        </div>
        <aside className="badge-panel">
          <div className="section-heading"><div><h2>Your badges</h2><p>Little milestones, worth celebrating</p></div><span className="count-bubble">{user.badges?.length || 0}</span></div>
          <div className="badge-list">{Object.keys(badgeNames).map(key => {
            const badge = user.badges?.find(item => item.key === key);
            return <div className={`badge-row ${badge ? 'unlocked' : 'locked'}`} key={key}><span className="badge-icon">{badgeIcons[key]}</span><span><strong>{badgeNames[key]}</strong><small>{badge ? `Unlocked ${format(new Date(badge.unlockedAt), 'MMM d, yyyy')}` : 'Keep building your rhythm'}</small></span><span className="badge-status">{badge ? '✓' : '·'}</span></div>;
          })}</div>
          <div className="member-since">A HabitFlow member since {format(new Date(user.createdAt), 'MMMM yyyy')}</div>
        </aside>
      </div>
      {deleting && <Modal title="Permanently delete your account?" onClose={() => setDeleting(false)}><p className="confirm-copy">This will permanently delete your profile, every habit, and all check-in history. This can’t be undone.</p><div className="form-actions"><button className="button button-quiet" onClick={() => setDeleting(false)}>Cancel</button><button className="button button-danger" onClick={deleteAccount}>Delete everything</button></div></Modal>}
    </div>
  );
}
