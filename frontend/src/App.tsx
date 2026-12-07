import { FormEvent, useState } from 'react';

type Role = 'traveler' | 'travel-agency';
type IconName = 'mail' | 'lock' | 'user' | 'phone' | 'building';

function Icon({ name }: { name: IconName }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  const shapes: Record<IconName, React.ReactNode> = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    phone: <><path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 3a14 14 0 0 1-6-6l3-2-2-5z"/></>,
    building: <><path d="M4 21V7l8-4 8 4v14M2 21h20M9 21v-5h6v5M8 9h1m6 0h1M8 12h1m6 0h1"/></>,
  };
  return <svg {...common}>{shapes[name]}</svg>;
}

function App() {
  const [screen, setScreen] = useState<'home' | 'auth'>('home');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<Role>('traveler');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const body: Record<string, string> = {
      email: String(form.get('email') ?? '').trim(),
      password: String(form.get('password') ?? ''),
    };
    if (mode === 'register') {
      body.fullName = String(form.get('fullName') ?? '').trim();
      body.phone = String(form.get('phone') ?? '').trim();
      body.confirmPassword = String(form.get('confirmPassword') ?? '');
      body.role = role;
      if (body.password !== body.confirmPassword) {
        setMessage({ kind: 'error', text: 'Your passwords do not match.' });
        setBusy(false);
        return;
      }
    }
    try {
      const response = await fetch(`/api/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const responseText = await response.text();
      let result: { message?: string; token?: string; user?: { fullName?: string } } = {};
      if (responseText.trim()) {
        try {
          result = JSON.parse(responseText) as typeof result;
        } catch {
          if (!response.ok) {
            throw new Error(response.status >= 500
              ? 'The account service is unavailable. Check that the API and database are running.'
              : 'The server returned an unreadable response. Please try again.');
          }
        }
      }
      if (!response.ok) {
        throw new Error(result.message ?? (response.status >= 500
          ? 'The account service is unavailable. Check that the API and database are running.'
          : 'Something went wrong. Please try again.'));
      }
      if (!result.token || !result.user) throw new Error('The server response was incomplete. Please try again.');
      if (mode === 'login' && !remember) {
        sessionStorage.setItem('smartTravelToken', result.token);
        localStorage.removeItem('smartTravelToken');
      } else {
        localStorage.setItem('smartTravelToken', result.token);
        sessionStorage.removeItem('smartTravelToken');
      }
      setMessage({ kind: 'success', text: mode === 'register' ? 'Your account is ready. You are signed in.' : `Welcome back, ${result.user.fullName}!` });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Start the backend and check its database connection.' : error instanceof Error ? error.message : 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'login' ? 'Welcome Back!' : 'Create Account';
  return (
    <main className="page-shell">
      {screen === 'home' ? <section className="welcome-card" aria-labelledby="welcome-title">
        <div className="welcome-brand-space" aria-hidden="true" />
        <div className="welcome-copy">
          <p className="welcome-eyebrow">SMART TRAVEL NEPAL</p>
          <h1 id="welcome-title">Explore Nepal<br/>Your Way</h1>
          <p className="welcome-description">Discover amazing destinations with ease.</p>
        </div>
        <div className="welcome-actions">
          <button className="submit-button" type="button" onClick={() => { setMode('login'); setMessage(null); setScreen('auth'); }}>Log In <span aria-hidden="true">→</span></button>
          <button className="outline-button" type="button" onClick={() => { setMode('register'); setMessage(null); setScreen('auth'); }}>Sign Up</button>
        </div>
      </section> :
      <section className="auth-card" aria-labelledby="form-title">
        <button className="back-button" type="button" onClick={() => { setScreen('home'); setMessage(null); }} aria-label="Back to welcome page">←</button>
        <div className="intro">
          <h1 id="form-title">{title}</h1>
          <p>{mode === 'login' ? 'Log in to continue your journey' : 'Start planning your next trip'}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && <>
            <label className="input-wrap"><Icon name="user"/><input name="fullName" placeholder="Full Name" autoComplete="name" required minLength={2}/></label>
            <label className="input-wrap"><Icon name="mail"/><input name="email" type="email" placeholder="Email Address" autoComplete="email" required/></label>
            <label className="input-wrap"><Icon name="phone"/><input name="phone" type="tel" placeholder="Phone Number" autoComplete="tel" required minLength={7}/></label>
            <PasswordField name="password" placeholder="Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password"/>
            <PasswordField name="confirmPassword" placeholder="Confirm Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password"/>
            <fieldset className="role-picker">
              <legend>I am a:</legend>
              <button type="button" className={role === 'traveler' ? 'role-option selected' : 'role-option'} onClick={() => setRole('traveler')}><Icon name="user"/>Traveler</button>
              <button type="button" className={role === 'travel-agency' ? 'role-option selected' : 'role-option'} onClick={() => setRole('travel-agency')}><Icon name="building"/>Travel Agency</button>
            </fieldset>
          </>}

          {mode === 'login' && <>
            <label className="input-wrap"><Icon name="mail"/><input name="email" type="email" placeholder="Email Address" autoComplete="email" required/></label>
            <PasswordField name="password" placeholder="Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="current-password"/>
            <div className="form-options">
              <label className="remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)}/><span>Remember Me</span></label>
              <button className="text-button" type="button" onClick={() => setMessage({ kind: 'error', text: 'Password reset is not available yet. Please contact the administrator.' })}>Forgot Password?</button>
            </div>
          </>}

          {message && <div role="status" className={`notice ${message.kind}`}>{message.text}</div>}
          <button className="submit-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log In' : 'Sign Up'} <span aria-hidden="true">→</span></button>
        </form>

        <p className="switch-mode">{mode === 'login' ? <>Don’t have an account? <button type="button" onClick={() => { setMode('register'); setMessage(null); }}>Sign Up</button></> : <>Already have an account? <button type="button" onClick={() => { setMode('login'); setMessage(null); }}>Log In</button></>}</p>
      </section>
      }
    </main>
  );
}

function PasswordField({ name, placeholder, visible, onToggle, autoComplete }: { name: string; placeholder: string; visible: boolean; onToggle: () => void; autoComplete: string }) {
  return <label className="input-wrap"><Icon name="lock"/><input name={name} type={visible ? 'text' : 'password'} placeholder={placeholder} autoComplete={autoComplete} minLength={8} required/><button type="button" className="visibility-toggle" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? 'Hide' : 'Show'}</button></label>;
}

export default App;
