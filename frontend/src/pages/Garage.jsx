import { useState } from 'react';
import { BatteryFull, Car, Plug, Plus, Trash2 } from 'lucide-react';
import VehicleModal from '../components/VehicleModal.jsx';
import Empty from '../components/Empty.jsx';
import { VEHICLE_COLORS } from '../utils.js';

export default function Garage({ data, busy, actions, loading }) {
  const [adding, setAdding] = useState(false);
  const [confirmId, setConfirmId] = useState(null);

  const save = async (v) => {
    const ok = await actions.addVehicle(v);
    if (ok) setAdding(false);
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <p className="muted">{data.vehicles.length} vehicle{data.vehicles.length === 1 ? '' : 's'} · used to match compatible chargers</p>
        <button className="btn btn-primary btn-sm push-right" onClick={() => setAdding(true)}><Plus size={15} /> Add vehicle</button>
      </div>

      {!loading && data.vehicles.length === 0 && (
        <Empty icon={Car} title="Your garage is empty" text="Add your EV to start booking chargers." action={<button className="btn btn-primary btn-sm" onClick={() => setAdding(true)}>Add vehicle</button>} />
      )}

      <div className="vehicle-grid">
        {data.vehicles.map((v) => {
          const color = VEHICLE_COLORS[v.color] || VEHICLE_COLORS.volt;
          const range = Math.round(v.batteryKwh * 3.5);
          return (
            <article className="vehicle-card" key={v.id} style={{ '--car': color }}>
              <div className="vehicle-art">
                <svg viewBox="0 0 300 110" aria-hidden="true">
                  <path d="M20 84 C 20 68, 38 62, 62 60 L 98 38 C 110 31, 125 28, 145 28 L 182 28 C 200 28, 214 36, 226 50 L 236 60 C 258 63, 280 70, 280 84 Z" fill="var(--car)" fillOpacity=".16" stroke="var(--car)" strokeWidth="2" />
                  <path d="M104 44 L 146 38 L 146 60 L 82 61 Z M156 38 L 184 38 C 196 38, 206 46, 214 58 L 156 60 Z" fill="var(--car)" fillOpacity=".25" />
                  <circle cx="82" cy="86" r="16" fill="#0b1220" stroke="var(--car)" strokeWidth="3" />
                  <circle cx="222" cy="86" r="16" fill="#0b1220" stroke="var(--car)" strokeWidth="3" />
                </svg>
                {v.plate && <span className="plate">{v.plate}</span>}
              </div>
              <div className="vehicle-info">
                <small>{v.make}</small>
                <h3>{v.model}</h3>
                <div className="vehicle-specs">
                  <span><BatteryFull size={14} /> {v.batteryKwh} kWh</span>
                  <span><Plug size={14} /> {v.connectorType}</span>
                  <span>≈ {range} mi range</span>
                </div>
              </div>
              <div className="vehicle-foot">
                {confirmId === v.id ? (
                  <>
                    <span className="muted">Remove this vehicle?</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setConfirmId(null)}>Keep</button>
                    <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => actions.removeVehicle(v).then(() => setConfirmId(null))}>Remove</button>
                  </>
                ) : (
                  <button className="link danger" onClick={() => setConfirmId(v.id)}><Trash2 size={14} /> Remove</button>
                )}
              </div>
            </article>
          );
        })}
        <button className="vehicle-add" onClick={() => setAdding(true)}>
          <span><Plus size={22} /></span>
          Add another vehicle
        </button>
      </div>

      {adding && <VehicleModal busy={busy} onClose={() => setAdding(false)} onSave={save} />}
    </div>
  );
}
