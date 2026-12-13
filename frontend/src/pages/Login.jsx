import { useMemo, useState } from 'react';
import { ArrowRight, BatteryCharging, Eye, EyeOff, Leaf, Lock, Mail, MapPin, Sparkles, User, Zap } from 'lucide-react';
import { api } from '../api.js';

const DEMO = { email: 'demo@chargeway.com', password: 'Charge@123' };

function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const levels = ['Too short', 'Weak', 'Okay', 'Good', 'Strong', 'Excellent'];
  return { score, label: levels[score] };
}

export default function Login({ onSignIn }) {
  const [mode, setMode] = useState('signin');
  const [form, setForm] = useState({ fullName: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const strength = useMemo(() => passwordStrength(form.password), [form.password]);
  const isSignup = mode === 'signup';

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const switchMode = (next) => {
    setMode(next);
    setError('');
  };

  const submit = async (e, credentials) => {
    e?.preventDefault();
    setError('');
    const body = credentials || (isSignup ? form : { email: form.email, password: form.password });
    if (!credentials && isSignup && form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    setLoading(true);
    try {
      const result = await api(credentials || !isSignup ? '/api/auth/login' : '/api/auth/register', { method: 'POST', body });
      onSignIn(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const useDemo = () => {
    setMode('signin');
    setForm({ ...form, ...DEMO });
    submit(null, DEMO);
  };

  return (
    <div className="login">
      <div className="login-aurora" aria-hidden="true">
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <div className="grid-floor" />
      </div>

      {/* ---------- left: brand story ---------- */}
      <section className="login-hero">
        <div className="brand brand-lg">
          <div className="brand-mark"><Zap size={20} fill="currentColor" /></div>
          <span>charge<b>way</b></span>
        </div>

        <div className="hero-copy">
          <div className="pill"><Sparkles size={14} /> Smart EV charging, made effortless</div>
          <h1>
            Charge smarter.<br />
            <span className="gradient-text">Drive further.</span>
          </h1>
          <p>Find a fast charger nearby, reserve your bay in seconds and watch your car charge live — all in one place.</p>
        </div>

        <div className="scene" aria-hidden="true">
          <div className="orbit o1" />
          <div className="orbit o2" />
          <svg className="scene-svg" viewBox="0 0 520 260">
            <defs>
              <linearGradient id="car-body" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="100%" stopColor="#0f172a" />
              </linearGradient>
              <linearGradient id="volt-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3cf0a0" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
              <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
            </defs>
            {/* charger */}
            <rect x="420" y="70" width="62" height="150" rx="14" fill="url(#car-body)" stroke="#334155" />
            <rect x="432" y="86" width="38" height="26" rx="6" fill="#0b1220" stroke="#3cf0a0" strokeOpacity=".5" />
            <text x="451" y="104" textAnchor="middle" className="scene-kw">142</text>
            <circle cx="451" cy="134" r="5" fill="#3cf0a0" filter="url(#glow)" className="blink" />
            {/* cable with flowing energy */}
            <path id="cable" d="M420 160 C 380 170, 380 205, 330 196" fill="none" stroke="#1e293b" strokeWidth="9" strokeLinecap="round" />
            <path d="M420 160 C 380 170, 380 205, 330 196" fill="none" stroke="url(#volt-line)" strokeWidth="3" strokeLinecap="round" className="flow" filter="url(#glow)" />
            {/* car */}
            <path d="M40 196 C 40 170, 70 160, 110 156 L 170 120 C 190 108, 215 104, 245 104 L 300 104 C 330 104, 350 118, 368 140 L 380 156 C 400 160, 410 172, 410 196 Z" fill="url(#car-body)" stroke="#334155" />
            <path d="M178 126 L 240 116 L 240 150 L 140 154 Z" fill="#0ea5e9" fillOpacity=".18" stroke="#38bdf8" strokeOpacity=".4" />
            <path d="M252 116 L 300 116 C 320 116, 336 128, 348 146 L 252 150 Z" fill="#0ea5e9" fillOpacity=".18" stroke="#38bdf8" strokeOpacity=".4" />
            <path d="M44 180 L 402 180" stroke="url(#volt-line)" strokeWidth="2" opacity=".85" filter="url(#glow)" />
            <circle cx="120" cy="200" r="27" fill="#0b1220" stroke="#475569" strokeWidth="5" />
            <circle cx="120" cy="200" r="9" fill="#334155" />
            <circle cx="320" cy="200" r="27" fill="#0b1220" stroke="#475569" strokeWidth="5" />
            <circle cx="320" cy="200" r="9" fill="#334155" />
            <ellipse cx="225" cy="236" rx="200" ry="8" fill="#3cf0a0" opacity=".12" />
          </svg>

          <div className="float-card fc1">
            <span className="fc-icon"><BatteryCharging size={16} /></span>
            <div><b>78%</b><small>Battery · +112 mi</small></div>
          </div>
          <div className="float-card fc2">
            <span className="fc-icon sky"><MapPin size={16} /></span>
            <div><b>6 chargers</b><small>within 2 miles</small></div>
          </div>
          <div className="float-card fc3">
            <span className="fc-icon amber"><Leaf size={16} /></span>
            <div><b>128 kg</b><small>CO₂ saved this month</small></div>
          </div>
        </div>

        <div className="hero-stats">
          <div><b>4</b><span>Microservices</span></div>
          <div><b>350 kW</b><span>Peak charging</span></div>
          <div><b>24/7</b><span>Live availability</span></div>
        </div>
      </section>

      {/* ---------- right: form ---------- */}
      <section className="login-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button role="tab" aria-selected={!isSignup} className={!isSignup ? 'active' : ''} onClick={() => switchMode('signin')}>Sign in</button>
            <button role="tab" aria-selected={isSignup} className={isSignup ? 'active' : ''} onClick={() => switchMode('signup')}>Create account</button>
            <span className={`tab-glider ${isSignup ? 'right' : ''}`} />
          </div>

          <div className="auth-head">
            <h2>{isSignup ? 'Join ChargeWay' : 'Welcome back'}</h2>
            <p>{isSignup ? 'Create your free account and start charging in minutes.' : 'Sign in to manage your bookings and charging sessions.'}</p>
          </div>

          <form onSubmit={submit} className="auth-form" noValidate>
            {isSignup && (
              <label className="float-field">
                <User size={18} className="field-icon" />
                <input required value={form.fullName} onChange={set('fullName')} placeholder=" " autoComplete="name" />
                <span>Full name</span>
              </label>
            )}
            <label className="float-field">
              <Mail size={18} className="field-icon" />
              <input required type="email" value={form.email} onChange={set('email')} placeholder=" " autoComplete="email" />
              <span>Email address</span>
            </label>
            <label className="float-field">
              <Lock size={18} className="field-icon" />
              <input
                required
                type={showPassword ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                placeholder=" "
                autoComplete={isSignup ? 'new-password' : 'current-password'}
              />
              <span>Password</span>
              <button type="button" className="eye" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </label>

            {isSignup && form.password && (
              <div className="strength">
                <div className="strength-bars">
                  {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= strength.score ? `on s${strength.score}` : ''} />)}
                </div>
                <small>{strength.label}</small>
              </div>
            )}

            {error && <div className="form-error" role="alert">{error}</div>}

            <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
              {loading ? <span className="spinner" /> : <>{isSignup ? 'Create account' : 'Sign in'} <ArrowRight size={18} /></>}
            </button>
          </form>

          <div className="divider"><span>or</span></div>

          <button className="btn btn-ghost btn-lg demo-btn" onClick={useDemo} disabled={loading}>
            <Zap size={17} /> Explore with the demo account
          </button>
          <p className="demo-hint">demo@chargeway.com · Charge@123</p>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : 'New to ChargeWay?'}{' '}
            <button onClick={() => switchMode(isSignup ? 'signin' : 'signup')}>{isSignup ? 'Sign in' : 'Create one'}</button>
          </p>
        </div>
        <p className="login-foot">Passwords are encrypted with BCrypt · Secured with JWT</p>
      </section>
    </div>
  );
}
