import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const guestAttempted = useRef(false);
  const [openingGuest, setOpeningGuest] = useState(false);

  useEffect(() => {
    if (isRegister || user || guestAttempted.current || localStorage.getItem('habitflow_guest_disabled') === 'true') return;
    guestAttempted.current = true;
    setOpeningGuest(true);
    login({ email: 'demo@habitflow.app', password: 'HabitFlowDemo1' })
      .then(() => toast.success('Welcome to the HabitFlow guest demo'))
      .catch(error => {
        const message = error.response
          ? getErrorMessage(error)
          : 'Start the API and MongoDB, seed the demo account, then reload.';
        setValues(current => ({ ...current, email: 'demo@habitflow.app', password: 'HabitFlowDemo1' }));
        setErrors(current => ({ ...current, form: `Guest sign-in unavailable: ${message}` }));
      })
      .finally(() => setOpeningGuest(false));
  }, [isRegister, login, user]);

  if (user) return <Navigate to="/" replace />;

  const update = event => {
    setValues(current => ({ ...current, [event.target.name]: event.target.value }));
    setErrors(current => ({ ...current, [event.target.name]: '' }));
  };
  const submit = async event => {
    event.preventDefault();
    const nextErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) nextErrors.email = 'Enter a valid email address.';
    if (values.password.length < 8) nextErrors.password = 'Use at least 8 characters.';
    if (isRegister && !/[a-z]/.test(values.password)) nextErrors.password = 'Include a lowercase letter.';
    if (isRegister && !/[A-Z]/.test(values.password)) nextErrors.password = 'Include an uppercase letter.';
    if (isRegister && !/\d/.test(values.password)) nextErrors.password = 'Include a number.';
    if (isRegister && values.password !== values.confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.';
    if (isRegister && !values.name.trim()) nextErrors.name = 'Your name is required.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    setBusy(true);
    try {
      if (isRegister) {
        await register({ ...values, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC' });
        toast.success('Welcome to HabitFlow!');
        navigate('/', { replace: true });
      } else {
        await login({ email: values.email, password: values.password });
        const requestedPath = location.state?.from?.pathname;
        const destination = typeof requestedPath === 'string' &&
          requestedPath.startsWith('/') &&
          !requestedPath.startsWith('//') &&
          !requestedPath.startsWith('/\\')
          ? requestedPath
          : '/';
        navigate(destination, { replace: true });
      }
    } catch (error) {
      const message = getErrorMessage(error);
      setErrors(current => ({ ...current, form: message }));
      toast.error(message);
    } finally { setBusy(false); }
  };

  return (
    <main className="auth-page">
      <div className="auth-decoration"><div className="auth-orb" /><div className="auth-quote"><span>✦</span><p>“You do not rise to the level of your goals. You fall to the level of your systems.”</p><small>Build a rhythm that works for you.</small></div></div>
      <div className="auth-form-wrap">
        <Link to="/" className="brand auth-brand"><span className="brand-mark">H</span><span>habitflow</span></Link>
        <div className="auth-form-content">
          <span className="eyebrow">{isRegister ? 'START YOUR JOURNEY' : 'WELCOME BACK'}</span>
          <h1>{isRegister ? 'Make room for better.' : 'Good to see you again.'}</h1>
          <p className="auth-subtitle">{isRegister ? 'A little consistency goes a long way.' : 'Pick up right where you left off.'}</p>
          <form className="stack-form" onSubmit={submit} noValidate>
            {isRegister && <label className="field">Your name<input autoComplete="name" name="name" value={values.name} onChange={update} placeholder="Alex Morgan" aria-invalid={Boolean(errors.name)} />{errors.name && <small className="field-error">{errors.name}</small>}</label>}
            <label className="field">Email address<input autoComplete="email" type="email" name="email" value={values.email} onChange={update} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />{errors.email && <small className="field-error">{errors.email}</small>}</label>
            <label className="field">Password<input autoComplete={isRegister ? 'new-password' : 'current-password'} type="password" name="password" value={values.password} onChange={update} placeholder="At least 8 characters" aria-invalid={Boolean(errors.password)} />{errors.password && <small className="field-error">{errors.password}</small>}</label>
            {isRegister && <label className="field">Confirm password<input autoComplete="new-password" type="password" name="confirmPassword" value={values.confirmPassword} onChange={update} placeholder="Type it again" aria-invalid={Boolean(errors.confirmPassword)} />{errors.confirmPassword && <small className="field-error">{errors.confirmPassword}</small>}</label>}
            {!isRegister && <div className="forgot-link"><Link to="/forgot-password">Forgot password?</Link></div>}
            {errors.form && <div className="inline-error" role="alert">{errors.form}</div>}
            <button className="button button-primary auth-submit" disabled={busy || openingGuest}>{busy || openingGuest ? (openingGuest ? 'Opening guest demo…' : 'Please wait…') : isRegister ? 'Create your account' : 'Sign in'} <span aria-hidden="true">→</span></button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to HabitFlow?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="auth-privacy">Your progress is private and belongs to you.</p>
        </div>
      </div>
    </main>
  );
}
