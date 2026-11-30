import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import useAuth from '../hooks/useAuth';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      toast.success(data.message);
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setBusy(false); }
  };
  return <main className="auth-page single-auth"><div className="auth-form-wrap">
    <Link to="/login" className="brand auth-brand"><span className="brand-mark">H</span><span>habitflow</span></Link>
    <div className="auth-form-content"><span className="eyebrow">ACCOUNT RECOVERY</span><h1>Forgot your password?</h1><p className="auth-subtitle">Enter your email and we’ll send a reset link that’s valid for 15 minutes.</p>
      <form className="stack-form" onSubmit={submit}><label className="field">Email address<input type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button></form>
      <p className="auth-switch"><Link to="/login">← Back to sign in</Link></p>
    </div>
  </div></main>;
}

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const submit = async event => {
    event.preventDefault();
    if (values.password.length < 8 || !/[a-z]/.test(values.password) || !/[A-Z]/.test(values.password) || !/\d/.test(values.password)) {
      return toast.error('Use 8+ characters with uppercase, lowercase, and a number');
    }
    if (values.password !== values.confirmPassword) return toast.error('Passwords do not match');
    setBusy(true);
    try {
      const { data } = await api.put(`/auth/reset-password/${token}`, values);
      setUser(data.data.user);
      toast.success('Password updated');
      navigate('/', { replace: true });
    } catch (error) { toast.error(getErrorMessage(error)); }
    finally { setBusy(false); }
  };
  return <main className="auth-page single-auth"><div className="auth-form-wrap">
    <Link to="/login" className="brand auth-brand"><span className="brand-mark">H</span><span>habitflow</span></Link>
    <div className="auth-form-content"><span className="eyebrow">SECURE YOUR ACCOUNT</span><h1>Choose a new password</h1><p className="auth-subtitle">Make it strong and something you haven’t used before.</p>
      <form className="stack-form" onSubmit={submit}><label className="field">New password<input type="password" autoComplete="new-password" value={values.password} onChange={event => setValues({ ...values, password: event.target.value })} minLength="8" required /></label><label className="field">Confirm new password<input type="password" autoComplete="new-password" value={values.confirmPassword} onChange={event => setValues({ ...values, confirmPassword: event.target.value })} required /></label><button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Updating…' : 'Reset password'}</button></form>
    </div>
  </div></main>;
}
