import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell, BatteryCharging, CalendarDays, Car, CheckCircle2, ChevronDown, LayoutDashboard, LogOut, MapPin,
  Menu, UserRound, X, XCircle, Zap,
} from 'lucide-react';
import { api, checkHealth, SERVICES } from '../api.js';
import { initials, timeAgo } from '../utils.js';
import Overview from './Overview.jsx';
import Stations from './Stations.jsx';
import Bookings from './Bookings.jsx';
import Charging from './Charging.jsx';
import Garage from './Garage.jsx';
import Profile from './Profile.jsx';
import BookingModal from '../components/BookingModal.jsx';

const NAV = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'stations', label: 'Find a charger', icon: MapPin },
  { key: 'bookings', label: 'My bookings', icon: CalendarDays },
  { key: 'charging', label: 'Live charging', icon: BatteryCharging },
  { key: 'garage', label: 'My garage', icon: Car },
  { key: 'profile', label: 'Profile', icon: UserRound },
];

const TITLES = {
  overview: ['Overview', 'Your charging at a glance'],
  stations: ['Find a charger', 'Live availability across the city'],
  bookings: ['My bookings', 'Upcoming and past reservations'],
  charging: ['Live charging', 'Track your session in real time'],
  garage: ['My garage', 'Vehicles linked to your account'],
  profile: ['Profile', 'Your account details'],
};

export default function Dashboard({ user, onSignOut, onUserChange }) {
  const [page, setPage] = useState('overview');
  const [navOpen, setNavOpen] = useState(false);
  const [data, setData] = useState({ vehicles: [], stations: [], bookings: [], sessions: [], stats: null, notifications: [] });
  const [active, setActive] = useState({ session: null, fetchedAt: 0 });
  const [health, setHealth] = useState({});
  const [loading, setLoading] = useState(true);
  const [errors, setErrors] = useState([]);
  const [toast, setToast] = useState(null);
  const [bookingStation, setBookingStation] = useState(null);
  const [busy, setBusy] = useState(false);
  const toastTimer = useRef();

  const notify = useCallback((message, tone = 'success') => {
    clearTimeout(toastTimer.current);
    setToast({ message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  // Load everything. Each service is loaded on its own so one failing service does not blank the page.
  const refresh = useCallback(async () => {
    const calls = {
      vehicles: ['user service', api('/api/vehicles')],
      stations: ['station service', api('/api/stations')],
      bookings: ['booking service', api('/api/bookings')],
      sessions: ['charging service', api('/api/sessions')],
      stats: ['charging service', api('/api/sessions/stats')],
      notifications: ['charging service', api('/api/notifications')],
      active: ['charging service', api('/api/sessions/active')],
    };
    const keys = Object.keys(calls);
    const results = await Promise.allSettled(keys.map((k) => calls[k][1]));
    const next = {};
    const failed = new Set();
    results.forEach((r, i) => {
      const key = keys[i];
      if (r.status === 'fulfilled') next[key] = r.value;
      else failed.add(calls[key][0]);
    });
    setData((prev) => ({
      ...prev,
      ...Object.fromEntries(Object.entries(next).filter(([k]) => k !== 'active').map(([k, v]) => [k, v ?? prev[k]])),
    }));
    if ('active' in next) setActive({ session: next.active || null, fetchedAt: Date.now() });
    setErrors([...failed]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    checkHealth().then(setHealth);
    const id = setInterval(() => checkHealth().then(setHealth), 20000);
    return () => clearInterval(id);
  }, [refresh]);

  // While charging, poll the server every few seconds (the UI animates in between).
  useEffect(() => {
    if (!active.session) return undefined;
    const id = setInterval(async () => {
      try {
        const s = await api('/api/sessions/active');
        if (s) setActive({ session: s, fetchedAt: Date.now() });
        else {
          await refresh();
          notify('Charging complete — your car is ready!');
        }
      } catch {
        /* keep the last value; the next poll will retry */
      }
    }, 4000);
    return () => clearInterval(id);
  }, [active.session?.id, refresh, notify]);

  const run = async (fn, success) => {
    setBusy(true);
    try {
      const result = await fn();
      await refresh();
      if (success) notify(success);
      return result;
    } catch (e) {
      notify(e.message, 'error');
      return null;
    } finally {
      setBusy(false);
    }
  };

  const actions = {
    go: (p) => {
      setPage(p);
      setNavOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    book: (station) => {
      if (!data.vehicles.length) {
        notify('Add a vehicle to your garage first', 'error');
        setPage('garage');
        return;
      }
      setBookingStation(station);
    },
    cancelBooking: (b) => run(() => api(`/api/bookings/${b.id}/cancel`, { method: 'POST' }), `Booking ${b.reference} cancelled`),
    startCharging: async (b) => {
      const s = await run(() => api('/api/sessions/start', { method: 'POST', body: { bookingId: b.id } }), 'Charging started ⚡');
      if (s) setPage('charging');
    },
    stopCharging: (s) => run(() => api(`/api/sessions/${s.id}/stop`, { method: 'POST' }), 'Session stopped — receipt saved'),
    addVehicle: (v) => run(() => api('/api/vehicles', { method: 'POST', body: v }), `${v.make} ${v.model} added to your garage`),
    removeVehicle: (v) => run(() => api(`/api/vehicles/${v.id}`, { method: 'DELETE' }), `${v.make} ${v.model} removed`),
    saveProfile: async (p) => {
      const u = await run(() => api('/api/users/me', { method: 'PUT', body: p }), 'Profile updated');
      if (u) onUserChange(u);
      return u;
    },
    refresh,
  };

  const confirmBooking = async ({ vehicleId, startsAt, durationMinutes }) => {
    const b = await run(
      () => api('/api/bookings', { method: 'POST', body: { vehicleId, stationId: bookingStation.id, startsAt: startsAt.toISOString(), durationMinutes } }),
      'Bay reserved — see you there!'
    );
    if (b) {
      setBookingStation(null);
      setPage('bookings');
    }
  };

  const unread = data.notifications.filter((n) => !n.read).length;
  const [title, subtitle] = TITLES[page];
  const shared = { user, data, active, loading, busy, actions };

  return (
    <div className="shell">
      <aside className={`sidebar ${navOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <div className="brand">
            <div className="brand-mark"><Zap size={18} fill="currentColor" /></div>
            <span>charge<b>way</b></span>
          </div>
          <button className="icon-btn only-mobile" onClick={() => setNavOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>

        <nav className="nav">
          {NAV.map(({ key, label, icon: Icon }) => (
            <button key={key} className={`nav-item ${page === key ? 'active' : ''}`} onClick={() => actions.go(key)}>
              <Icon size={18} />
              <span>{label}</span>
              {key === 'charging' && active.session && <i className="live-dot" title="Charging now" />}
            </button>
          ))}
        </nav>

        <ServiceStatus health={health} />
      </aside>
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} />}

      <main className="main">
        <header className="topbar">
          <button className="icon-btn only-mobile" onClick={() => setNavOpen(true)} aria-label="Open menu"><Menu size={19} /></button>
          <div className="page-title">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="topbar-actions">
            <Notifications items={data.notifications} unread={unread} onOpen={() => unread && api('/api/notifications/read-all', { method: 'POST' }).then(refresh).catch(() => {})} />
            <UserMenu user={user} onSignOut={onSignOut} onProfile={() => actions.go('profile')} />
          </div>
        </header>

        {errors.length > 0 && (
          <div className="banner banner-error">
            <XCircle size={18} />
            <span>Could not load data from the {errors.join(', ')}. Check that {errors.length > 1 ? 'they are' : 'it is'} running.</span>
            <button className="btn btn-ghost btn-sm" onClick={refresh}>Retry</button>
          </div>
        )}

        <div className="page" key={page}>
          {page === 'overview' && <Overview {...shared} />}
          {page === 'stations' && <Stations {...shared} />}
          {page === 'bookings' && <Bookings {...shared} />}
          {page === 'charging' && <Charging {...shared} />}
          {page === 'garage' && <Garage {...shared} />}
          {page === 'profile' && <Profile {...shared} />}
        </div>
      </main>

      {bookingStation && (
        <BookingModal station={bookingStation} vehicles={data.vehicles} busy={busy} onClose={() => setBookingStation(null)} onConfirm={confirmBooking} />
      )}

      {toast && (
        <div className={`toast toast-${toast.tone}`} role="status">
          {toast.tone === 'error' ? <XCircle size={18} /> : <CheckCircle2 size={18} />}
          {toast.message}
        </div>
      )}
    </div>
  );
}

function ServiceStatus({ health }) {
  const allUp = SERVICES.every((s) => health[s.key] === 'up');
  return (
    <div className="service-status">
      <div className="service-status-head">
        <span>System status</span>
        <b className={allUp ? 'ok' : 'warn'}>{allUp ? 'All good' : 'Check'}</b>
      </div>
      {SERVICES.map((s) => {
        const state = health[s.key] || 'checking';
        return (
          <div className="service-row" key={s.key} title={`${s.name} · port ${s.port}`}>
            <i className={`status-dot ${state}`} />
            <span>{s.name}</span>
            <small>{state === 'up' ? ':' + s.port : state === 'db-down' ? 'DB down' : state === 'checking' ? '…' : 'offline'}</small>
          </div>
        );
      })}
      <div className="service-row db">
        <i className={`status-dot ${Object.values(health).some((v) => v === 'up') ? 'up' : 'down'}`} />
        <span>MySQL database</span>
        <small>:3306</small>
      </div>
    </div>
  );
}

function useClickOutside(onClose) {
  const ref = useRef();
  useEffect(() => {
    const handler = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);
  return ref;
}

function Notifications({ items, unread, onOpen }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  const icons = { STARTED: Zap, COMPLETED: CheckCircle2, INFO: Bell };
  return (
    <div className="dropdown" ref={ref}>
      <button
        className="icon-btn bell"
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        onClick={() => {
          setOpen(!open);
          if (!open) onOpen();
        }}
      >
        <Bell size={19} />
        {unread > 0 && <span className="badge">{unread}</span>}
      </button>
      {open && (
        <div className="menu notif-menu">
          <div className="menu-head">Notifications</div>
          {items.length === 0 && <div className="menu-empty">You’re all caught up.</div>}
          {items.slice(0, 8).map((n) => {
            const Icon = icons[n.type] || Bell;
            return (
              <div className={`notif ${n.read ? '' : 'unread'}`} key={n.id}>
                <span className={`notif-icon ${n.type?.toLowerCase()}`}><Icon size={15} /></span>
                <div>
                  <b>{n.title}</b>
                  <p>{n.message}</p>
                  <small>{timeAgo(n.createdAt)}</small>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function UserMenu({ user, onSignOut, onProfile }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useClickOutside(close);
  const label = useMemo(() => initials(user.fullName), [user.fullName]);
  return (
    <div className="dropdown" ref={ref}>
      <button className="user-chip" onClick={() => setOpen(!open)}>
        <span className="avatar">{label}</span>
        <span className="user-name">{user.fullName}</span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="menu user-menu">
          <div className="menu-user">
            <span className="avatar lg">{label}</span>
            <div><b>{user.fullName}</b><small>{user.email}</small></div>
          </div>
          <button className="menu-item" onClick={() => { close(); onProfile(); }}><UserRound size={16} /> Profile</button>
          <button className="menu-item danger" onClick={onSignOut}><LogOut size={16} /> Sign out</button>
        </div>
      )}
    </div>
  );
}
