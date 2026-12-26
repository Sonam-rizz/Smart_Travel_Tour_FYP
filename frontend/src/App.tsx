import { FormEvent, useEffect, useRef, useState } from 'react';
import AdminDashboard from './AdminDashboard';
import AgencyDashboard from './AgencyDashboard';
import front1 from '../mobile/assets/front1.jpg';
import front2 from '../mobile/assets/front2.jpg';
import front3 from '../mobile/assets/front3.jpg';
import front4 from '../mobile/assets/front4.jpg';

const welcomeImages = [front1, front2, front3, front4];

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
type OtpPurpose = 'registration' | 'password-reset';
type IconName = 'mail' | 'lock' | 'user' | 'phone' | 'building';
type AgencyReviewInfo = { fullName?: string; documentName?: string; applicationReference?: string; createdAt?: string };

function passwordRequirementsMet(value: string) {
  return /[0-9]/.test(value) && /[^A-Za-z0-9\s]/.test(value);
}

function passwordRequirementMessage(value: string) {
  const missing = [];
  if (!/[0-9]/.test(value)) missing.push('number');
  if (!/[^A-Za-z0-9\s]/.test(value)) missing.push('special character');
  return missing.length ? `Add a ${missing.join(' and a ')}.` : 'Requirements met';
}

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
  const [screen, setScreen] = useState<'home' | 'auth' | 'dashboard' | 'otp-sent' | 'verify-otp' | 'reset-password' | 'agency-pending'>(() => {
    const path = window.location.pathname;
    if (path === '/login' || path === '/signup') return 'auth';
    if (path === '/admin' || path === '/dashboard') return 'dashboard';
    return sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') ? 'dashboard' : 'home';
  });
  const [userName, setUserName] = useState(() =>
    sessionStorage.getItem('smartTravelUserName') || localStorage.getItem('smartTravelUserName') || 'Sonam',
  );
  const [accountRole, setAccountRole] = useState(() => sessionStorage.getItem('smartTravelRole') || localStorage.getItem('smartTravelRole') || 'traveler');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [forgotPassword, setForgotPassword] = useState(false);
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>('registration');
  const [otpDestination, setOtpDestination] = useState('your email address');
  const [developmentCode, setDevelopmentCode] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const otpInputs = useRef<Array<HTMLInputElement | null>>([]);
  const [role, setRole] = useState<Role>('traveler');
  const [agencyDocument, setAgencyDocument] = useState<File | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordRequirementMet, setPasswordRequirementMet] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [agencyReviewInfo, setAgencyReviewInfo] = useState<AgencyReviewInfo | null>(null);
  const [activeWelcomeImage, setActiveWelcomeImage] = useState(0);
  const welcomeCarousel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncRoute = () => {
      const path = window.location.pathname;
      if (path === '/login' || path === '/signup') {
        setMode(path === '/signup' ? 'register' : 'login');
        setForgotPassword(false);
        setScreen('auth');
      } else if (path === '/admin' || path === '/dashboard') {
        const token = sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken');
        const savedRole = sessionStorage.getItem('smartTravelRole') || localStorage.getItem('smartTravelRole') || 'traveler';
        if (token && (path !== '/admin' || savedRole === 'admin')) setScreen('dashboard');
        else {
          window.history.replaceState({}, '', '/login');
          setMode('login');
          setForgotPassword(false);
          setScreen('auth');
        }
      } else {
        setScreen(sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken') ? 'dashboard' : 'home');
      }
    };
    window.addEventListener('popstate', syncRoute);
    return () => window.removeEventListener('popstate', syncRoute);
  }, []);

  useEffect(() => {
    const path = window.location.pathname;
    const token = sessionStorage.getItem('smartTravelToken') || localStorage.getItem('smartTravelToken');
    const savedRole = sessionStorage.getItem('smartTravelRole') || localStorage.getItem('smartTravelRole') || 'traveler';
    if ((path === '/admin' && (!token || savedRole !== 'admin')) || (path === '/dashboard' && !token)) {
      window.history.replaceState({}, '', '/login');
      setMode('login');
      setForgotPassword(false);
      setScreen('auth');
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const submittedEmail = String(form.get('email') ?? email).trim().toLowerCase();
    setEmail(submittedEmail);
    const body: Record<string, string> = { email: submittedEmail };
    if (mode === 'login' && !forgotPassword) body.password = String(form.get('password') ?? '');
    if (mode === 'register') {
      body.fullName = String(form.get('fullName') ?? '').trim();
      body.phone = String(form.get('phone') ?? phone).replace(/\D/g, '').slice(0, 10);
      body.password = String(form.get('password') ?? '');
      body.confirmPassword = String(form.get('confirmPassword') ?? '');
      body.role = role;
      if (role === 'travel-agency') {
        if (!agencyDocument) {
          setMessage({ kind: 'error', text: 'Attach your company registration document (PDF or JPG).'});
          setBusy(false);
          return;
        }
        if (agencyDocument.size > 3 * 1024 * 1024 || !['application/pdf', 'image/jpeg', 'image/png'].includes(agencyDocument.type)) {
          setMessage({ kind: 'error', text: 'Use a PDF, JPG, or PNG file under 3 MB.' });
          setBusy(false);
          return;
        }
        body.documentName = agencyDocument.name;
        body.documentType = agencyDocument.type;
        try {
          body.documentData = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
            reader.onerror = () => reject(new Error('The company document could not be read.'));
            reader.readAsDataURL(agencyDocument);
          });
        } catch {
          setMessage({ kind: 'error', text: 'The company document could not be read. Please select it again.' });
          setBusy(false);
          return;
        }
      }
      if (!passwordRequirementsMet(body.password)) {
        setMessage({ kind: 'error', text: 'Include at least one number and one special character in your password.' });
        setBusy(false);
        return;
      }
      if (body.password !== body.confirmPassword) {
        setMessage({ kind: 'error', text: 'Your passwords do not match.' });
        setBusy(false);
        return;
      }
    }
    try {
      const endpoint = mode === 'register' ? 'register' : forgotPassword ? 'forgot-password' : 'login';
      const response = await fetch(`/api/auth/${endpoint}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      const responseText = await response.text();
      let result: { message?: string; token?: string; agencyApprovalPending?: boolean; user?: { fullName?: string; role?: string; agencyApprovalStatus?: string; applicationReference?: string; createdAt?: string; companyDocument?: { name?: string } }; destination?: string; developmentCode?: string } = {};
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
        if (result.agencyApprovalPending) {
          setAgencyReviewInfo({
            fullName: result.user?.fullName,
            documentName: result.user?.companyDocument?.name,
            applicationReference: result.user?.applicationReference,
            createdAt: result.user?.createdAt,
          });
          setScreen('agency-pending');
          return;
        }
        throw new Error(result.message ?? (response.status >= 500
          ? 'The account service is unavailable. Check that the API and database are running.'
          : 'Something went wrong. Please try again.'));
      }
      if (mode === 'register' || forgotPassword) {
        setOtpPurpose(mode === 'register' ? 'registration' : 'password-reset');
        setOtpDestination(result.destination || 'your email address');
        setDevelopmentCode(result.developmentCode || '');
        setOtpCode('');
        setScreen('otp-sent');
      } else {
        if (result.user?.role === 'travel-agency' && result.user.agencyApprovalStatus !== 'approved') {
          throw new Error('Your agency application is waiting for admin approval. We will email you when it is approved.');
        }
        if (!result.token || !result.user) throw new Error('The server response was incomplete. Please try again.');
        saveSession(result.token, result.user.fullName ?? 'Traveler', !remember, result.user.role);
        setAccountRole(result.user.role || 'traveler');
        setUserName(result.user.fullName ?? 'Traveler');
        window.history.replaceState({}, '', result.user.role === 'admin' ? '/admin' : '/dashboard');
        setScreen('dashboard');
      }
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Start the backend and check its database connection.' : error instanceof Error ? error.message : 'Could not reach the server.' });
    } finally {
      setBusy(false);
    }
  }

  function saveSession(token: string, name: string, temporary: boolean, roleName = 'traveler') {
    const storage = temporary ? sessionStorage : localStorage;
    const otherStorage = temporary ? localStorage : sessionStorage;
    storage.setItem('smartTravelToken', token);
    storage.setItem('smartTravelUserName', name);
    storage.setItem('smartTravelRole', roleName);
    otherStorage.removeItem('smartTravelToken');
    otherStorage.removeItem('smartTravelUserName');
    otherStorage.removeItem('smartTravelRole');
  }

  function logout() {
    ['smartTravelToken', 'smartTravelUserName', 'smartTravelRole'].forEach((key) => {
      sessionStorage.removeItem(key);
      localStorage.removeItem(key);
    });
    setAccountRole('traveler');
    setUserName('Traveler');
    window.history.replaceState({}, '', '/');
    setScreen('home');
  }

  async function verifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{6}$/.test(otpCode)) {
      setMessage({ kind: 'error', text: 'Enter the six-digit verification code.' });
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch('/api/auth/verify-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, code: otpCode, purpose: otpPurpose }),
      });
      const result = await response.json() as { message?: string; token?: string; resetToken?: string; agencyApprovalPending?: boolean; user?: { fullName?: string; role?: string; agencyApprovalStatus?: string; applicationReference?: string; createdAt?: string; companyDocument?: { name?: string } } };
      if (!response.ok) throw new Error(result.message ?? 'The code could not be verified. Try again.');
      if (otpPurpose === 'password-reset') {
        if (!result.resetToken) throw new Error('The reset session could not be started. Request a new code.');
        setResetToken(result.resetToken);
        setScreen('reset-password');
      } else {
        if (result.agencyApprovalPending) {
          setAgencyReviewInfo({
            fullName: result.user?.fullName,
            documentName: result.user?.companyDocument?.name,
            applicationReference: result.user?.applicationReference,
            createdAt: result.user?.createdAt,
          });
          setScreen('agency-pending');
          return;
        }
        if (!result.token || !result.user) throw new Error('The account could not be created. Please try again.');
        saveSession(result.token, result.user.fullName ?? 'Traveler', false, result.user.role || 'traveler');
        setAccountRole(result.user.role || 'traveler');
        setUserName(result.user.fullName ?? 'Traveler');
        window.history.replaceState({}, '', result.user.role === 'admin' ? '/admin' : '/dashboard');
        setScreen('dashboard');
      }
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Check that the backend is running.' : error instanceof Error ? error.message : 'The code could not be verified.' });
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch('/api/auth/resend-otp', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, purpose: otpPurpose }),
      });
      const result = await response.json() as { message?: string; destination?: string; developmentCode?: string };
      if (!response.ok) throw new Error(result.message ?? 'A new code could not be sent.');
      setOtpDestination(result.destination || otpDestination);
      setDevelopmentCode(result.developmentCode || '');
      setOtpCode('');
      setMessage({ kind: 'success', text: result.message ?? 'A new code has been sent.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Check that the backend is running.' : error instanceof Error ? error.message : 'A new code could not be sent.' });
    } finally {
      setBusy(false);
    }
  }

  async function updatePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get('password') ?? '');
    if (!passwordRequirementsMet(password)) {
      setMessage({ kind: 'error', text: 'Include at least one number and one special character in your password.' });
      return;
    }
    if (password !== String(form.get('confirmPassword') ?? '')) {
      setMessage({ kind: 'error', text: 'Your passwords do not match.' });
      return;
    }
    setMessage(null);
    setBusy(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${resetToken}` }, body: JSON.stringify({ password }),
      });
      const result = await response.json() as { message?: string };
      if (!response.ok) throw new Error(result.message ?? 'Your password could not be updated.');
      setMode('login');
      setForgotPassword(false);
      setScreen('auth');
      setMessage({ kind: 'success', text: 'Password updated. Log in with your new password.' });
    } catch (error) {
      setMessage({ kind: 'error', text: error instanceof TypeError ? 'Unable to reach the API. Check that the backend is running.' : error instanceof Error ? error.message : 'Your password could not be updated.' });
    } finally {
      setBusy(false);
    }
  }

  function updateOtpDigit(index: number, value: string) {
    const digits = value.replace(/\D/g, '');
    if (digits.length > 1 && index === 0) {
      const pasted = digits.slice(0, 6);
      setOtpCode(pasted);
      otpInputs.current[Math.min(pasted.length, 5)]?.focus();
      return;
    }
    const next = otpCode.split('');
    next[index] = digits.slice(-1);
    setOtpCode(next.join('').slice(0, 6));
    if (digits && index < 5) otpInputs.current[index + 1]?.focus();
  }

  const title = forgotPassword ? 'Reset Password' : mode === 'login' ? 'Welcome Back!' : 'Create Account';
  return (
    <main className="page-shell">
      {screen === 'agency-pending' && agencyReviewInfo ? <AgencyPendingPage info={agencyReviewInfo} onBackToSignIn={() => {
        setMode('login'); setForgotPassword(false); setMessage(null); setAgencyReviewInfo(null); setScreen('auth');
      }} /> : screen === 'dashboard' ? accountRole === 'admin' ? <AdminDashboard name={userName} onLogout={logout} /> : accountRole === 'travel-agency' ? <AgencyDashboard name={userName} onLogout={logout} /> : <UserDashboard name={userName} onLogout={logout} /> : screen === 'otp-sent' ? <section className="otp-card" aria-labelledby="otp-sent-title">
        <div className="otp-content sent-content">
          <h1 id="otp-sent-title">{developmentCode ? 'Development code ready' : 'Code sent!'}</h1>
          {developmentCode
            ? <p>SMTP isn’t configured, so no email was sent. Use this local code to continue.</p>
            : <p>We’ve sent a 6-digit verification code to {otpDestination}.</p>}
          {developmentCode && <p className="development-code">Local development code: <strong>{developmentCode}</strong></p>}
          <button className="otp-primary" type="button" onClick={() => { setMessage(null); setScreen('verify-otp'); otpInputs.current[0]?.focus(); }}>Enter verification code</button>
          <p className="otp-footnote">Check your inbox to continue</p>
        </div>
      </section> : screen === 'verify-otp' ? <section className="otp-card" aria-labelledby="otp-title">
        <div className="otp-content verify-content">
          <button className="otp-back" type="button" onClick={() => { setScreen('otp-sent'); setMessage(null); }} aria-label="Back to code sent screen">←</button>
          <h1 id="otp-title">Verify your email</h1>
          <p className="otp-subtitle">Enter the 6-digit code we sent to<br/> {otpDestination}</p>
          <form className="otp-form" onSubmit={verifyCode}>
            <label className="otp-label">Verification code</label>
            <div className="otp-inputs" role="group" aria-label="Six-digit verification code">
              {Array.from({ length: 6 }, (_, index) => <input
                key={index}
                ref={(element) => { otpInputs.current[index] = element; }}
                value={otpCode[index] ?? ''}
                onChange={(event) => updateOtpDigit(index, event.target.value)}
                onKeyDown={(event) => { if (event.key === 'Backspace' && !otpCode[index] && index > 0) otpInputs.current[index - 1]?.focus(); }}
                onPaste={(event) => {
                  if (index === 0) {
                    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
                    if (pasted) { event.preventDefault(); setOtpCode(pasted); otpInputs.current[Math.min(pasted.length, 5)]?.focus(); }
                  }
                }}
                type="text" inputMode="numeric" autoComplete={index === 0 ? 'one-time-code' : 'off'} maxLength={index === 0 ? 6 : 1} aria-label={`Digit ${index + 1}`}
              />)}
            </div>
            {message && <div role="status" className={`notice ${message.kind}`}>{message.text}</div>}
            <button className="otp-primary" type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Verify code'}</button>
          </form>
          <p className="otp-link-row">Didn’t receive an email? <button type="button" onClick={resendCode} disabled={busy}>Resend code</button></p>
          {developmentCode && <p className="development-code">Local development code: <strong>{developmentCode}</strong></p>}
          <p className="otp-link-row wrong-number">Wrong email? <button type="button" onClick={() => { setScreen('auth'); setForgotPassword(otpPurpose === 'password-reset'); setMessage(null); }}>Change email</button></p>
        </div>
      </section> : screen === 'reset-password' ? <section className="otp-card" aria-labelledby="reset-title">
        <div className="otp-content reset-content">
          <h1 id="reset-title">Create a new password</h1>
          <p className="otp-subtitle">Choose a new password for your account.</p>
          <form className="auth-form reset-form" onSubmit={updatePassword}>
            <PasswordField name="password" placeholder="New password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password" showRequirement onRequirementChange={setPasswordRequirementMet}/>
            <PasswordField name="confirmPassword" placeholder="Confirm new password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password" disabled={!passwordRequirementMet}/>
            {message && <div role="status" className={`notice ${message.kind}`}>{message.text}</div>}
            <button className="otp-primary" type="submit" disabled={busy || !passwordRequirementMet}>{busy ? 'Updating…' : 'Update password'}</button>
          </form>
        </div>
      </section> : screen === 'home' ? <section className="welcome-card" aria-labelledby="welcome-title">
        <div className="welcome-carousel" ref={welcomeCarousel} role="region" aria-label="Nepal travel photos" tabIndex={0} onScroll={(event) => {
          const carousel = event.currentTarget;
          setActiveWelcomeImage(Math.max(0, Math.min(welcomeImages.length - 1, Math.round(carousel.scrollLeft / carousel.clientWidth))));
        }}>
          {welcomeImages.map((image, index) => <div className="welcome-slide" key={image} aria-label={`Nepal travel photo ${index + 1} of ${welcomeImages.length}`}><img src={image} alt={`Nepal mountain landscape ${index + 1}`} draggable="false"/></div>)}
        </div>
        <div className="welcome-shade" aria-hidden="true"/>
        <div className="welcome-copy">
          <p className="welcome-eyebrow">Smart Travel Across Nepal</p>
          <h1 id="welcome-title">Every valley and<br/>peak, one route away.</h1>
        </div>
        <div className="welcome-dots" aria-label={`Photo ${activeWelcomeImage + 1} of ${welcomeImages.length}`}>
          {welcomeImages.map((_, index) => <button key={index} type="button" className={index === activeWelcomeImage ? 'active' : ''} aria-label={`Show photo ${index + 1}`} aria-current={index === activeWelcomeImage ? 'true' : undefined} onClick={() => welcomeCarousel.current?.children[index]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })}/>) }
        </div>
        <div className="welcome-actions">
          <button className="submit-button" type="button" onClick={() => { window.history.pushState({}, '', '/login'); setEmail(''); setPhone(''); setForgotPassword(false); setMode('login'); setMessage(null); setScreen('auth'); }}>Login</button>
          <button className="outline-button" type="button" onClick={() => { window.history.pushState({}, '', '/signup'); setEmail(''); setPhone(''); setForgotPassword(false); setMode('register'); setMessage(null); setScreen('auth'); }}>Sign up</button>
        </div>
      </section> :
      <section className="auth-card" aria-labelledby="form-title">
        <button className="back-button" type="button" onClick={() => { window.history.pushState({}, '', '/'); setScreen('home'); setForgotPassword(false); setMessage(null); }} aria-label="Back to welcome page">←</button>
        <div className="intro">
          <h1 id="form-title">{title}</h1>
          <p>{forgotPassword ? 'We’ll send a verification code to your email' : mode === 'login' ? 'Log in to continue your journey' : role === 'travel-agency' ? 'Register your travel agency for verification' : 'Start planning your next trip'}</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'register' && !forgotPassword && <>
            <label className="form-field-label">{role === 'travel-agency' ? 'Full Name / Agency Name' : 'Full Name'}<span className="input-wrap"><Icon name="user"/><input name="fullName" placeholder={role === 'travel-agency' ? 'Himalayan Crest Travels' : 'Full Name'} autoComplete="name" required minLength={2}/></span></label>
            <label className="form-field-label">Email Address<span className="input-wrap"><Icon name="mail"/><input name="email" type="email" placeholder="example@email.com" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} required/></span></label>
            <label className="form-field-label">Phone Number<span className="input-wrap"><Icon name="phone"/><input name="phone" type="tel" inputMode="numeric" placeholder="+977 980-0000000" autoComplete="off" value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, '').slice(-10))} maxLength={10} pattern="[0-9]{10}" title="Enter exactly 10 digits" required/></span></label>
            <div className="form-field-label"><span>Password</span><PasswordField name="password" placeholder="Create a password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password" showRequirement onRequirementChange={setPasswordRequirementMet}/></div>
            <div className="form-field-label"><span>Confirm Password</span><PasswordField name="confirmPassword" placeholder="Re-enter password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="new-password" disabled={!passwordRequirementMet}/></div>
            <fieldset className="role-picker">
              <legend className="sr-only">Account type</legend>
              <button type="button" className={role === 'traveler' ? 'role-option selected' : 'role-option'} onClick={() => { setRole('traveler'); setAgencyDocument(null); }}><Icon name="user"/>Traveler</button>
              <button type="button" className={role === 'travel-agency' ? 'role-option selected' : 'role-option'} onClick={() => setRole('travel-agency')}><Icon name="building"/>Travel Agency</button>
            </fieldset>
            {role === 'travel-agency' && <label className="form-field-label">Company Document<div className="document-upload"><span>{agencyDocument?.name || 'Upload Company Document (PDF / JPG)'}</span><b>Attach</b><input aria-label="Upload company document" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setAgencyDocument(event.target.files?.[0] || null)} required/></div></label>}
          </>}

          {mode === 'login' && <>
            <label className="input-wrap"><Icon name="mail"/><input name="email" type="email" placeholder="Email Address" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} required/></label>
            {!forgotPassword && <PasswordField name="password" placeholder="Password" visible={showPassword} onToggle={() => setShowPassword(!showPassword)} autoComplete="current-password"/>}
            {!forgotPassword && <div className="form-options">
              <label className="remember"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)}/><span>Remember Me</span></label>
              <button className="text-button" type="button" onClick={() => { setForgotPassword(true); setMessage(null); }}>Forgot Password?</button>
            </div>}
          </>}

          {message && <div role="status" className={`notice ${message.kind}`}>{message.text}</div>}
          <button className="submit-button" type="submit" disabled={busy || (mode === 'register' && !passwordRequirementMet)}>{busy ? 'Please wait…' : forgotPassword ? 'Send verification code' : mode === 'login' ? 'Log In' : 'Sign Up'} {!forgotPassword && !(mode === 'register' && role === 'travel-agency') && <span aria-hidden="true">→</span>}</button>
        </form>

        {!forgotPassword && <p className="switch-mode">{mode === 'login' ? <>Don’t have an account? <button type="button" onClick={() => { setEmail(''); setPhone(''); setMode('register'); setMessage(null); }}>Sign Up</button></> : <>Already have an account? <button type="button" onClick={() => { setEmail(''); setPhone(''); setMode('login'); setForgotPassword(false); setMessage(null); }}>Log In</button></>}</p>}
        {forgotPassword && <p className="switch-mode"><button type="button" onClick={() => { setForgotPassword(false); setMessage(null); }}>Back to login</button></p>}
      </section>
      }
    </main>
  );
}

function AgencyPendingPage({ info, onBackToSignIn }: { info: AgencyReviewInfo; onBackToSignIn: () => void }) {
  const submittedDate = info.createdAt && !Number.isNaN(Date.parse(info.createdAt))
    ? new Date(info.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : 'Application received';

  return <section className="agency-pending-page" aria-labelledby="agency-pending-title">
    <div className="agency-pending-card">
      <div className="agency-pending-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M7 3h10M7 21h10M8 4c0 4 1.4 5.6 4 8-2.6 2.4-4 4-4 8m8-16c0 4-1.4 5.6-4 8 2.6 2.4 4 4 4 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M9 5h6l-1 4-2 2-2-2-1-4Zm0 14h6l-1-4-2-2-2 2-1 4Z" fill="currentColor"/></svg></div>
      <span className="agency-pending-badge"><i/>Pending Admin Review</span>
      <h1 id="agency-pending-title">Application Under Review</h1>
      <p className="agency-pending-intro">Your email is verified and your agency application is in the review queue. You can sign in after our admin team approves your account.</p>

      <div className="agency-pending-steps" aria-label="Application status">
        <div className="agency-pending-step complete"><span className="step-icon" aria-hidden="true">✓</span><div><strong>Account &amp; document submitted</strong><p>{info.fullName || 'Agency account'} · {info.documentName || 'Company document received'}</p></div></div>
        <div className="agency-pending-step active"><span className="step-icon" aria-hidden="true">…</span><div><strong>Admin verification in progress</strong><p>Our team is reviewing your agency details.</p></div></div>
        <div className="agency-pending-step"><span className="step-icon lock-step" aria-hidden="true">▣</span><div><strong>Sign-in unlocks after approval</strong><p>We’ll notify you by email when your account is approved.</p></div></div>
      </div>

      <div className="agency-application-reference"><div><span>Application reference</span><strong>{info.applicationReference || 'Reference pending'}</strong></div><span>{submittedDate}</span></div>
      <button className="agency-pending-back" type="button" onClick={onBackToSignIn}>Back to Sign In</button>
      <p className="agency-pending-support">Need help? Contact <a href="mailto:support@smarttravelnepal.com.np">support@smarttravelnepal.com.np</a></p>
    </div>
  </section>;
}

function UserDashboard({ name, onLogout }: { name: string; onLogout: () => void }) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Home');
  const [listings, setListings] = useState<Array<{ _id: string; title: string; type: 'Tour package' | 'Transportation'; description: string; price: number; image?: string; route?: string; duration?: string; availableSeats?: number; tags?: string[]; includedServices?: string[]; itinerary?: string; tripType?: string; vehicleType?: string; vehiclePlateDriver?: string; agencyId?: { fullName?: string } }>>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch('/api/listings').then(async (response) => {
      const result = await response.json() as { listings?: Array<{ _id: string; title: string; type: 'Tour package' | 'Transportation'; description: string; price: number; image?: string; route?: string; duration?: string; availableSeats?: number; tags?: string[]; includedServices?: string[]; itinerary?: string; tripType?: string; vehicleType?: string; vehiclePlateDriver?: string; agencyId?: { fullName?: string } }> };
      if (!response.ok) throw new Error('Could not load available services.');
      if (active) setListings(result.listings || []);
    }).catch(() => { if (active) setListings([]); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const visibleListings = listings.filter((listing) => {
    const categoryMatches = activeTab === 'Transport' ? listing.type === 'Transportation' : activeTab === 'Tours' ? listing.type === 'Tour package' : true;
    return categoryMatches && `${listing.title} ${listing.description} ${listing.route || ''} ${listing.duration || ''} ${(listing.tags || []).join(' ')} ${listing.agencyId?.fullName || ''}`.toLowerCase().includes(search.toLowerCase());
  });
  return <section className="dashboard" aria-label="User dashboard"><div className="dashboard-scroll">
    <header className="dashboard-header"><div className="user-avatar" aria-hidden="true">{name.charAt(0).toUpperCase()}</div><div className="dashboard-greeting"><p className="dashboard-location"><DashboardIcon name="pin"/> Kathmandu, Nepal</p><h1>Hello, {name.split(' ')[0]}</h1></div><button className="notification-button" type="button" aria-label="Notifications"><DashboardIcon name="bell"/><i /></button></header>
    <label className="destination-search"><span><DashboardIcon name="search"/></span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search packages and routes..." aria-label="Search services" /><button type="button" aria-label="Search filters"><DashboardIcon name="sliders"/></button></label>
    <div className="dashboard-actions"><button className="dashboard-action" type="button" onClick={() => setActiveTab('Transport')}><span className="action-symbol transport-symbol"><DashboardIcon name="bus"/></span><strong>Transportation</strong><small>Find vehicles &amp; transport services</small></button><button className="dashboard-action" type="button" onClick={() => setActiveTab('Tours')}><span className="action-symbol tour-symbol"><DashboardIcon name="hike"/></span><strong>Tour Packages</strong><small>Discover agency listings</small></button></div>
    <div className="featured-heading"><h2>{activeTab === 'Transport' ? 'Available transportation' : activeTab === 'Tours' ? 'Available tour packages' : 'Available services'}</h2><span className="user-listing-count">{visibleListings.length}</span></div>
    {activeTab === 'Profile' ? <div className="profile-panel"><span>Signed in as {name}</span><button type="button" onClick={onLogout}>Log out</button></div> : loading ? <p className="no-destinations">Loading services…</p> : visibleListings.length ? <div className="user-listing-grid">{visibleListings.map((listing) => <article className="user-service-card" key={listing._id}>{listing.image && <img className="user-service-image" src={listing.image} alt={listing.title} />}<div className="user-service-type">{listing.type}</div><h3>{listing.title}</h3>{(listing.route || listing.duration) && <p className="user-service-route">{listing.route}{listing.route && listing.duration ? ' · ' : ''}{listing.duration}{listing.vehicleType ? ` · ${listing.vehicleType}` : ''}{listing.availableSeats ? ` · ${listing.availableSeats} seats available` : ''}</p>}{listing.description && <p>{listing.description}</p>}{listing.itinerary && <p className="user-service-itinerary">{listing.itinerary}</p>}{listing.includedServices?.length ? <p className="user-service-inclusions"><strong>Included:</strong> {listing.includedServices.join(', ')}</p> : null}<div className="user-service-footer"><span><small>Provided by</small><strong>{listing.agencyId?.fullName || 'Travel agency'}</strong></span><b>NPR {listing.price.toLocaleString('en-IN')}</b></div></article>)}</div> : <div className="user-empty-services"><span className="user-empty-icon">⌕</span><h3>{search ? 'No matching services' : 'No services available yet'}</h3><p>{search ? 'Try a different search or clear the search field.' : 'Travel packages and transportation services published by verified agencies will appear here.'}</p>{search && <button type="button" onClick={() => setSearch('')}>Clear search</button>}</div>}
  </div><nav className="dashboard-nav" aria-label="Dashboard navigation">{[{ label: 'Home', icon: 'home' as const }, { label: 'Transport', icon: 'bus' as const }, { label: 'Tours', icon: 'tours' as const }, { label: 'Profile', icon: 'profile' as const }].map((tab) => <button key={tab.label} type="button" className={activeTab === tab.label ? 'dashboard-tab active' : 'dashboard-tab'} onClick={() => setActiveTab(tab.label)} aria-current={activeTab === tab.label ? 'page' : undefined}><span><DashboardIcon name={tab.icon}/></span>{tab.label}</button>)}</nav></section>;
}

function PasswordField({ name, placeholder, visible, onToggle, autoComplete, showRequirement = false, onRequirementChange, disabled = false }: { name: string; placeholder: string; visible: boolean; onToggle: () => void; autoComplete: string; showRequirement?: boolean; onRequirementChange?: (met: boolean) => void; disabled?: boolean }) {
  const [value, setValue] = useState('');
  useEffect(() => { onRequirementChange?.(false); }, [onRequirementChange]);
  const requirementMet = passwordRequirementsMet(value);
  return <><label className={`input-wrap${disabled ? ' input-disabled' : ''}`}><Icon name="lock"/><input name={name} type={visible ? 'text' : 'password'} placeholder={placeholder} autoComplete={autoComplete} minLength={8} required disabled={disabled} onChange={(event) => { setValue(event.target.value); onRequirementChange?.(passwordRequirementsMet(event.target.value)); }}/><button type="button" className="visibility-toggle" onClick={onToggle} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? 'Hide' : 'Show'}</button></label>{showRequirement && value.length > 0 && <p className={`password-hint${requirementMet ? ' met' : ''}`}>{passwordRequirementMessage(value)}</p>}</>;
}

export default App;
