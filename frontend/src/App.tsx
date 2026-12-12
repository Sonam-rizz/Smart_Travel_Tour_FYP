import { FormEvent, useState } from 'react';
import fewaLake from '../mobile/assets/fewa.jpg';

type DashboardIconName = 'pin' | 'bell' | 'search' | 'sliders' | 'bus' | 'hike' | 'home' | 'tours' | 'profile' | 'compass';

function DashboardIcon({ name }: { name: DashboardIconName }) {
  const base = { width: 19, height: 19, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true as const };
  const paths: Record<DashboardIconName, React.ReactNode> = {
    pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.5"/><path d="m16 16 4.2 4.2"/></>,
    sliders: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="1.7" fill="currentColor"/><circle cx="15" cy="12" r="1.7" fill="currentColor"/><circle cx="8" cy="18" r="1.7" fill="currentColor"/></>,
    bus: <><rect x="5" y="3" width="14" height="17" rx="3"/><path d="M5 9h14M8 14h.01M16 14h.01M8 20v2m8-2v2"/></>,
    hike: <><circle cx="14" cy="4" r="2"/><path d="m12 8-3 4 3 2 1 6m-4-8-3 5m6-5 4 3 2 5m-8-6-3 7m6-8 3-4"/></>,
    home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></>,
    tours: <><rect x="5" y="5" width="14" height="16" rx="2"/><path d="M9 5V3h6v2M9 9v8m6-8v8"/></>,
    profile: <><circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0Z"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></>,
  };
  return <svg {...base}>{paths[name]}</svg>;
}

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
  const [screen, setScreen] = useState<'home' | 'auth' | 'dashboard'>(() =>
    sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') ? 'dashboard' : 'home',
  );
  const [userName, setUserName] = useState(() =>
    sessionStorage.getItem('smartTravelUserName') || localStorage.getItem('smartTravelUserName') || 'Sonam',
  );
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
        sessionStorage.setItem('smartTravelUserName', result.user.fullName ?? 'Traveler');
        localStorage.removeItem('smartTravelToken');
        localStorage.removeItem('smartTravelUserName');
      } else {
        localStorage.setItem('smartTravelToken', result.token);
        localStorage.setItem('smartTravelUserName', result.user.fullName ?? 'Traveler');
        sessionStorage.removeItem('smartTravelToken');
        sessionStorage.removeItem('smartTravelUserName');
      }
      setUserName(result.user.fullName ?? 'Traveler');
      setScreen('dashboard');
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Start the backend and check its database connection.' : error instanceof Error ? error.message : 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  }

  const title = mode === 'login' ? 'Welcome Back!' : 'Create Account';
  return (
    <main className="page-shell">
      {screen === 'dashboard' ? <UserDashboard name={userName} onLogout={() => {
        sessionStorage.removeItem('smartTravelToken');
        sessionStorage.removeItem('smartTravelUserName');
        localStorage.removeItem('smartTravelToken');
        localStorage.removeItem('smartTravelUserName');
        setUserName('Traveler');
        setScreen('home');
      }} /> : screen === 'home' ? <section className="welcome-card" aria-labelledby="welcome-title">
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

function UserDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const destinations = ['Pokhara & Phewa Lake'];
  const hasResults = destinations.some((destination) => destination.toLowerCase().includes(search.toLowerCase()));

  return <section className="dashboard" aria-label="User dashboard">
    <div className="dashboard-scroll">
      <header className="dashboard-header">
        <div className="user-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div>
        <div className="dashboard-greeting">
          <p className="dashboard-location"><DashboardIcon name="pin"/> Kathmandu, Nepal</p>
          <h1>Hello, {name.split(' ')[0]}</h1>
        </div>
        <button className="notification-button" type="button" aria-label="Notifications"><DashboardIcon name="bell"/><i /></button>
      </header>

      <label className="destination-search">
        <span><DashboardIcon name="search"/></span>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search destinations..." aria-label="Search destinations" />
        <button type="button" aria-label="Search filters"><DashboardIcon name="sliders"/></button>
      </label>

      <div className="dashboard-actions">
        <button className="dashboard-action" type="button" onClick={() => setActiveTab('Transport')}>
          <span className="action-symbol transport-symbol"><DashboardIcon name="bus"/></span>
          <strong>Transportation</strong>
          <small>Find vehicles &amp;<br/> transport services</small>
        </button>
        <button className="dashboard-action" type="button" onClick={() => setActiveTab('Tours')}>
          <span className="action-symbol tour-symbol"><DashboardIcon name="hike"/></span>
          <strong>Tour Packages</strong>
          <small>Discover amazing tours</small>
        </button>
      </div>

      <div className="featured-heading">
        <h2>Featured Destination</h2>
        <button type="button" onClick={() => { setSearch(''); setActiveTab('Tours'); }}>See all</button>
      </div>

      {hasResults ? <article className="destination-card">
        <img src={fewaLake} alt="Boats on Phewa Lake with the Annapurna mountains" />
        <div className="destination-details">
          <div className="destination-title-row">
            <div><p className="destination-category">Seasonal Pick · Kaski</p><h3>Pokhara &amp; Phewa Lake</h3></div>
            <span className="destination-rating"><b>★</b> 4.9</span>
          </div>
          <p className="destination-description">3 Days • 2 Nights with Kathmandu–Pokhara tourist coach, lakeside stay, and Sarangkot sunrise.</p>
          <div className="destination-footer">
            <p><small>Starting from</small><strong>NPR 18,900</strong></p>
            <button type="button" className="explore-package" onClick={() => setActiveTab('Tours')}><DashboardIcon name="compass"/> <span>Explore Package</span></button>
          </div>
        </div>
      </article> : <p className="no-destinations">No destinations match “{search}”.</p>}
      {activeTab === 'Profile' && <div className="profile-panel"><span>Signed in as {name}</span><button type="button" onClick={onLogout}>Log out</button></div>}
    </div>

    <nav className="dashboard-nav" aria-label="Dashboard navigation">
      {[
        { label: 'Home', icon: 'home' as const },
        { label: 'Transport', icon: 'bus' as const },
        { label: 'Tours', icon: 'tours' as const },
        { label: 'Profile', icon: 'profile' as const },
      ].map((tab) => <button key={tab.label} type="button" className={activeTab === tab.label ? 'dashboard-tab active' : 'dashboard-tab'} onClick={() => setActiveTab(tab.label)} aria-current={activeTab === tab.label ? 'page' : undefined}>
        <span><DashboardIcon name={tab.icon}/></span>{tab.label}
      </button>)}
    </nav>
  </section>;
}

function PasswordField({ name, placeholder, visible, onToggle, autoComplete }: { name: string; placeholder: string; visible: boolean; onToggle: () => void; autoComplete: string }) {
  return <label className="input-wrap"><Icon name="lock"/><input name={name} type={visible ? 'text' : 'password'} placeholder={placeholder} autoComplete={autoComplete} minLength={8} required/><button type="button" className="visibility-toggle" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? 'Hide' : 'Show'}</button></label>;
}

export default App;
