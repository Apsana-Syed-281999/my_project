import { BatteryCharging } from 'lucide-react';
import LiveSession from '../components/LiveSession.jsx';
import HistoryChart from '../components/HistoryChart.jsx';
import Empty from '../components/Empty.jsx';
import { formatTime, kwh, longDate, money } from '../utils.js';

export default function Charging({ data, active, busy, actions }) {
  const history = data.sessions.filter((s) => s.status === 'COMPLETED');
  const stats = data.stats;

  return (
    <div className="stack">
      <LiveSession large active={active} busy={busy} onStop={actions.stopCharging} onFind={() => actions.go('bookings')} />

      <section className="grid-2 wide-left">
        <div className="card">
          <div className="card-head"><div><h3>Session history</h3><p className="muted">{history.length} completed sessions</p></div></div>
          {history.length === 0 ? (
            <Empty icon={BatteryCharging} title="No sessions yet" text="Your charging receipts will appear here." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr><th>Date</th><th>Station</th><th>Vehicle</th><th className="num">Energy</th><th className="num">Cost</th></tr>
                </thead>
                <tbody>
                  {history.map((s) => (
                    <tr key={s.id}>
                      <td><b>{longDate(s.startedAt)}</b><small>{formatTime(s.startedAt)}</small></td>
                      <td>{s.stationName}</td>
                      <td className="muted">{s.vehicleLabel}</td>
                      <td className="num">{kwh(s.energyKwh)}</td>
                      <td className="num"><b>{money(s.cost)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="card">
          <div className="card-head"><div><h3>Energy trend</h3><p className="muted">Last 7 sessions</p></div></div>
          <HistoryChart sessions={data.sessions} />
          {stats && (
            <div className="mini-stats">
              <div><small>Total</small><b>{kwh(stats.energyKwh)}</b></div>
              <div><small>Spent</small><b>{money(stats.spent)}</b></div>
              <div><small>Avg price</small><b>{money(stats.averageCostPerKwh)}</b></div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
