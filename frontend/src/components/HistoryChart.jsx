import { shortDate } from '../utils.js';

// Energy delivered per completed session (most recent 7), drawn with plain CSS bars.
export default function HistoryChart({ sessions }) {
  const data = sessions
    .filter((s) => s.status === 'COMPLETED')
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .slice(-7);
  if (!data.length) return <div className="chart-empty">Complete a session to see your energy history.</div>;
  const max = Math.max(...data.map((s) => s.energyKwh), 1);
  return (
    <div className="chart" role="img" aria-label="Energy delivered per session">
      {data.map((s, i) => (
        <div className="bar-col" key={s.id}>
          <span className="bar-value">{s.energyKwh.toFixed(1)}</span>
          <div className="bar-track">
            <div className={`bar ${i === data.length - 1 ? 'bar-latest' : ''}`} style={{ height: `${(s.energyKwh / max) * 100}%` }} />
          </div>
          <span className="bar-label">{shortDate(s.startedAt)}</span>
        </div>
      ))}
    </div>
  );
}
