import { ArrowRight, CalendarDays, DollarSign, Leaf, MapPin, Zap } from 'lucide-react';
import LiveSession from '../components/LiveSession.jsx';
import HistoryChart from '../components/HistoryChart.jsx';
import StationCard from '../components/StationCard.jsx';
import { firstName, formatTime, greeting, money, relativeDay, stationDistance } from '../utils.js';

export default function Overview({ user, data, active, busy, actions, loading }) {
  const upcoming = data.bookings
    .filter((b) => b.status === 'BOOKED' && new Date(b.endsAt) > new Date())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const next = upcoming[0];
  const nearby = [...data.stations].sort((a, b) => stationDistance(a) - stationDistance(b)).slice(0, 3);
  const stats = data.stats || { energyKwh: 0, spent: 0, co2SavedKg: 0, sessions: 0, averageCostPerKwh: 0 };

  return (
    <div className="stack">
      <section className="hero-card">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-text">
          <span className="eyebrow">{greeting()}, {firstName(user.fullName)} 👋</span>
          <h2>{active.session ? 'Your car is charging right now.' : next ? 'Your next charge is all set.' : 'Where are you charging today?'}</h2>
          {next && !active.session ? (
            <p>
              <b>{next.stationName}</b> · {relativeDay(next.startsAt)} at {formatTime(next.startsAt)} · {next.durationMinutes} min
            </p>
          ) : (
            <p>{data.stations.length} stations nearby · {data.stations.reduce((n, s) => n + s.availableBays, 0)} bays free right now</p>
          )}
          <div className="hero-actions">
            {next && !active.session ? (
              <button className="btn btn-primary" disabled={busy} onClick={() => actions.startCharging(next)}><Zap size={16} /> Start charging</button>
            ) : (
              <button className="btn btn-primary" onClick={() => actions.go(active.session ? 'charging' : 'stations')}>
                {active.session ? 'View live session' : 'Find a charger'} <ArrowRight size={16} />
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => actions.go('bookings')}><CalendarDays size={16} /> My bookings</button>
          </div>
        </div>
      </section>

      <section className="stat-grid">
        <Stat icon={Zap} tone="volt" label="Energy charged" value={`${stats.energyKwh.toFixed(1)}`} unit="kWh" loading={loading} />
        <Stat icon={DollarSign} tone="sky" label="Total spent" value={money(stats.spent)} sub={`avg ${money(stats.averageCostPerKwh)}/kWh`} loading={loading} />
        <Stat icon={Leaf} tone="mint" label="CO₂ avoided" value={`${stats.co2SavedKg.toFixed(0)}`} unit="kg" sub="vs. a petrol car" loading={loading} />
        <Stat icon={CalendarDays} tone="amber" label="Upcoming" value={upcoming.length} unit={upcoming.length === 1 ? 'booking' : 'bookings'} sub={`${stats.sessions} sessions completed`} loading={loading} />
      </section>

      <section className="grid-2">
        <LiveSession active={active} busy={busy} onStop={actions.stopCharging} onFind={() => actions.go('bookings')} />
        <div className="card">
          <div className="card-head">
            <div><h3>Energy history</h3><p className="muted">kWh per session</p></div>
            <button className="link" onClick={() => actions.go('charging')}>All sessions <ArrowRight size={14} /></button>
          </div>
          <HistoryChart sessions={data.sessions} />
        </div>
      </section>

      <section>
        <div className="section-head">
          <div><h3>Nearest chargers</h3><p className="muted"><MapPin size={13} /> Based on downtown Detroit</p></div>
          <button className="link" onClick={() => actions.go('stations')}>See map <ArrowRight size={14} /></button>
        </div>
        <div className="station-grid">
          {loading && !nearby.length ? [1, 2, 3].map((i) => <div className="card skeleton" key={i} />) : nearby.map((s) => <StationCard key={s.id} station={s} onBook={actions.book} />)}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, tone, label, value, unit, sub, loading }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-icon"><Icon size={18} /></span>
      <small>{label}</small>
      {loading ? <span className="skeleton-line" /> : <b>{value}{unit && <i> {unit}</i>}</b>}
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}
