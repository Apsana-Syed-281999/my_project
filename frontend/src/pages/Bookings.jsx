import { useState } from 'react';
import { CalendarDays, Car, Clock, MapPin, X, Zap } from 'lucide-react';
import Empty from '../components/Empty.jsx';
import { formatTime, kwh, money, relativeDay } from '../utils.js';

const STATUS = {
  BOOKED: { label: 'Upcoming', tone: 'sky' },
  CHARGING: { label: 'Charging', tone: 'volt' },
  COMPLETED: { label: 'Completed', tone: 'mint' },
  CANCELLED: { label: 'Cancelled', tone: 'muted' },
  EXPIRED: { label: 'Missed', tone: 'amber' },
};

export default function Bookings({ data, active, busy, actions, loading }) {
  const [tab, setTab] = useState('upcoming');
  const now = new Date();
  const withState = data.bookings.map((b) => ({
    ...b,
    view: b.status === 'BOOKED' && new Date(b.endsAt) < now ? 'EXPIRED' : b.status,
  }));
  const upcoming = withState.filter((b) => b.view === 'BOOKED' || b.view === 'CHARGING').sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const past = withState.filter((b) => !upcoming.includes(b));
  const list = tab === 'upcoming' ? upcoming : past;

  return (
    <div className="stack">
      <div className="toolbar">
        <div className="segmented">
          <button className={tab === 'upcoming' ? 'selected' : ''} onClick={() => setTab('upcoming')}>Upcoming <span className="count">{upcoming.length}</span></button>
          <button className={tab === 'past' ? 'selected' : ''} onClick={() => setTab('past')}>Past <span className="count">{past.length}</span></button>
        </div>
        <button className="btn btn-primary btn-sm push-right" onClick={() => actions.go('stations')}><Zap size={15} /> New booking</button>
      </div>

      {loading && !data.bookings.length && [1, 2].map((i) => <div className="card skeleton short" key={i} />)}

      {!loading && list.length === 0 && (
        <Empty
          icon={CalendarDays}
          title={tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings yet'}
          text={tab === 'upcoming' ? 'Reserve a bay and it will show up here.' : 'Completed and cancelled bookings appear here.'}
          action={tab === 'upcoming' && <button className="btn btn-primary btn-sm" onClick={() => actions.go('stations')}>Find a charger</button>}
        />
      )}

      <div className="booking-list">
        {list.map((b) => {
          const st = STATUS[b.view];
          const d = new Date(b.startsAt);
          return (
            <article className={`booking-card ${b.view.toLowerCase()}`} key={b.id}>
              <div className="date-tile">
                <small>{d.toLocaleDateString('en-US', { month: 'short' })}</small>
                <b>{d.getDate()}</b>
                <small>{d.toLocaleDateString('en-US', { weekday: 'short' })}</small>
              </div>
              <div className="booking-main">
                <div className="booking-title">
                  <h3>{b.stationName}</h3>
                  <span className={`chip chip-${st.tone}`}>{st.label}</span>
                </div>
                <div className="booking-meta">
                  <span><Clock size={14} /> {relativeDay(b.startsAt)}, {formatTime(b.startsAt)} – {formatTime(b.endsAt)}</span>
                  <span><Car size={14} /> {b.vehicleLabel}</span>
                  <span><MapPin size={14} /> {b.stationAddress}</span>
                </div>
              </div>
              <div className="booking-side">
                <div className="booking-price">
                  <b>{money(b.estimatedCost)}</b>
                  <small>est. · {kwh(b.estimatedKwh)}</small>
                </div>
                <code className="ref">{b.reference}</code>
                {b.view === 'BOOKED' && (
                  <div className="booking-actions">
                    <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => actions.cancelBooking(b)}><X size={14} /> Cancel</button>
                    <button className="btn btn-primary btn-sm" disabled={busy || !!active.session} title={active.session ? 'Finish your current session first' : ''} onClick={() => actions.startCharging(b)}>
                      <Zap size={14} /> Start
                    </button>
                  </div>
                )}
                {b.view === 'CHARGING' && <button className="btn btn-primary btn-sm" onClick={() => actions.go('charging')}>View live</button>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
