import { useEffect, useState } from 'react';
import { BatteryCharging, Gauge, Leaf, Square, Timer, Zap } from 'lucide-react';
import ChargeRing from './ChargeRing.jsx';
import { formatClock, liveEnergy, money } from '../utils.js';

export default function LiveSession({ active, onStop, busy, large = false, onFind }) {
  const [now, setNow] = useState(Date.now());
  const session = active.session;

  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [session]);

  if (!session) {
    return (
      <div className={`card live-card idle ${large ? 'large' : ''}`}>
        <div className="idle-visual"><BatteryCharging size={34} /></div>
        <h3>No active session</h3>
        <p>Start charging from one of your bookings and track it live here.</p>
        {onFind && <button className="btn btn-ghost btn-sm" onClick={onFind}>View bookings</button>}
      </div>
    );
  }

  const energy = liveEnergy(session, active.fetchedAt, now);
  const progress = session.targetKwh ? energy / session.targetKwh : 0;
  const elapsedSim = ((now - new Date(session.startedAt).getTime()) / 1000) * session.speedFactor;
  const remainingKwh = Math.max(0, session.targetKwh - energy);
  const remainingSim = (remainingKwh / session.averagePowerKw) * 3600;
  const power = session.averagePowerKw * (0.92 + 0.08 * Math.sin(now / 900)); // small live wobble

  return (
    <div className={`card live-card ${large ? 'large' : ''}`}>
      <div className="live-head">
        <span className="live-tag"><i /> Charging now</span>
        <span className="muted">{session.bookingReference}</span>
      </div>
      <div className="live-body">
        <ChargeRing value={progress} size={large ? 230 : 150} stroke={large ? 16 : 11} pulse>
          <b className="ring-number">{Math.round(progress * 100)}<small>%</small></b>
          <span className="ring-caption">{energy.toFixed(2)} kWh</span>
        </ChargeRing>
        <div className="live-info">
          <h3>{session.vehicleLabel}</h3>
          <p className="muted">at {session.stationName}</p>
          <div className="live-metrics">
            <div><Zap size={15} /><small>Power</small><b>{power.toFixed(0)} kW</b></div>
            <div><Gauge size={15} /><small>Cost so far</small><b>{money(energy * session.pricePerKwh)}</b></div>
            <div><Timer size={15} /><small>Charge time</small><b>{formatClock(elapsedSim)}</b></div>
            <div><Leaf size={15} /><small>Time left</small><b>{formatClock(remainingSim)}</b></div>
          </div>
        </div>
      </div>
      <div className="live-foot">
        <span className="muted">Target {session.targetKwh.toFixed(1)} kWh · simulated at {session.speedFactor}× speed</span>
        <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => onStop(session)}>
          <Square size={13} fill="currentColor" /> Stop charging
        </button>
      </div>
    </div>
  );
}
