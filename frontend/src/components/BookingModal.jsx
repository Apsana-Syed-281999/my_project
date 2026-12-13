import { useMemo, useState } from 'react';
import { CalendarCheck, Car, MapPin, Zap } from 'lucide-react';
import Modal from './Modal.jsx';
import { estimateCharge, money, slotLabel, timeSlots, speedTier } from '../utils.js';

const DURATIONS = [30, 45, 60, 90, 120];

export default function BookingModal({ station, vehicles, onClose, onConfirm, busy }) {
  const compatible = vehicles.filter((v) => v.connectorType === station.connectorType);
  const [vehicleId, setVehicleId] = useState((compatible[0] || vehicles[0])?.id);
  const [day, setDay] = useState('today');
  const slots = useMemo(() => timeSlots(day), [day]);
  const [slot, setSlot] = useState(slots[0]);
  const [duration, setDuration] = useState(45);

  const vehicle = vehicles.find((v) => v.id === vehicleId);
  const activeSlot = slots.includes(slot) ? slot : slots[0];
  const estimate = estimateCharge(station, vehicle, duration);
  const mismatch = vehicle && vehicle.connectorType !== station.connectorType;

  const submit = () => {
    const [h, m] = activeSlot.split(':').map(Number);
    const start = new Date();
    if (day === 'tomorrow') start.setDate(start.getDate() + 1);
    start.setHours(h, m, 0, 0);
    onConfirm({ vehicleId, startsAt: start, durationMinutes: duration });
  };

  return (
    <Modal
      title="Reserve a charger"
      subtitle="Your bay is held for you for the whole booking window."
      onClose={onClose}
      footer={
        <>
          <div className="estimate">
            <small>Estimated</small>
            <strong>{money(estimate.cost)}</strong>
            <span>≈ {estimate.kwh.toFixed(1)} kWh</span>
          </div>
          <button className="btn btn-primary" disabled={busy || !vehicle || !activeSlot} onClick={submit}>
            <CalendarCheck size={17} /> {busy ? 'Reserving…' : 'Confirm booking'}
          </button>
        </>
      }
    >
      <div className="booking-station">
        <div className={`speed-badge ${speedTier(station.powerKw).key}`}><Zap size={16} fill="currentColor" /></div>
        <div>
          <strong>{station.name}</strong>
          <span><MapPin size={13} /> {station.address}</span>
        </div>
        <div className="booking-station-meta">
          <b>{station.powerKw} kW</b>
          <span>{station.connectorType} · {money(station.pricePerKwh)}/kWh · {station.availableBays} free</span>
        </div>
      </div>

      <label className="field-label">Vehicle</label>
      <div className="choice-grid">
        {vehicles.map((v) => (
          <button key={v.id} className={`choice ${v.id === vehicleId ? 'selected' : ''}`} onClick={() => setVehicleId(v.id)}>
            <Car size={16} />
            <span>{v.make} {v.model}</span>
            <small>{v.connectorType} · {v.batteryKwh} kWh</small>
          </button>
        ))}
      </div>
      {mismatch && <p className="hint warn">Heads up: this station has {station.connectorType} plugs and your vehicle uses {vehicle.connectorType}. Bring an adapter.</p>}

      <div className="field-row">
        <div>
          <label className="field-label">Day</label>
          <div className="segmented">
            {['today', 'tomorrow'].map((d) => (
              <button key={d} className={day === d ? 'selected' : ''} onClick={() => setDay(d)}>{d === 'today' ? 'Today' : 'Tomorrow'}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="slot">Start time</label>
          <select id="slot" className="input" value={activeSlot || ''} onChange={(e) => setSlot(e.target.value)} disabled={!slots.length}>
            {slots.length ? slots.map((s) => <option key={s} value={s}>{slotLabel(s)}</option>) : <option>No slots left today</option>}
          </select>
        </div>
      </div>

      <label className="field-label">Duration</label>
      <div className="segmented wide">
        {DURATIONS.map((d) => (
          <button key={d} className={duration === d ? 'selected' : ''} onClick={() => setDuration(d)}>{d} min</button>
        ))}
      </div>
    </Modal>
  );
}
