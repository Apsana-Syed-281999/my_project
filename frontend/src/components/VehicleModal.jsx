import { useState } from 'react';
import { Plus } from 'lucide-react';
import Modal from './Modal.jsx';
import { VEHICLE_COLORS } from '../utils.js';

const PRESETS = [
  { make: 'Chevrolet', model: 'Blazer EV', connectorType: 'NACS', batteryKwh: 85 },
  { make: 'Cadillac', model: 'LYRIQ', connectorType: 'NACS', batteryKwh: 102 },
  { make: 'Hyundai', model: 'IONIQ 5', connectorType: 'CCS', batteryKwh: 77 },
  { make: 'GMC', model: 'Sierra EV', connectorType: 'NACS', batteryKwh: 200 },
];

export default function VehicleModal({ onClose, onSave, busy }) {
  const [form, setForm] = useState({ make: '', model: '', plate: '', connectorType: 'CCS', batteryKwh: 75, color: 'volt' });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const valid = form.make.trim() && form.model.trim() && Number(form.batteryKwh) > 0;

  return (
    <Modal
      title="Add a vehicle"
      subtitle="We use this to match you with compatible chargers."
      onClose={onClose}
      footer={
        <button
          className="btn btn-primary"
          disabled={!valid || busy}
          onClick={() => onSave({ ...form, make: form.make.trim(), model: form.model.trim(), plate: form.plate.trim(), batteryKwh: Number(form.batteryKwh) })}
        >
          <Plus size={17} /> {busy ? 'Saving…' : 'Add to garage'}
        </button>
      }
    >
      <label className="field-label">Quick pick</label>
      <div className="preset-row">
        {PRESETS.map((p) => (
          <button key={p.model} className="chip" onClick={() => setForm({ ...form, ...p })}>{p.make} {p.model}</button>
        ))}
      </div>
      <div className="field-row">
        <div>
          <label className="field-label" htmlFor="make">Make</label>
          <input id="make" className="input" placeholder="e.g. Chevrolet" value={form.make} onChange={set('make')} />
        </div>
        <div>
          <label className="field-label" htmlFor="model">Model</label>
          <input id="model" className="input" placeholder="e.g. Blazer EV" value={form.model} onChange={set('model')} />
        </div>
      </div>
      <div className="field-row">
        <div>
          <label className="field-label">Connector</label>
          <div className="segmented">
            {['CCS', 'NACS'].map((c) => (
              <button key={c} className={form.connectorType === c ? 'selected' : ''} onClick={() => setForm({ ...form, connectorType: c })}>{c}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="field-label" htmlFor="battery">Battery (kWh)</label>
          <input id="battery" className="input" type="number" min="10" max="250" value={form.batteryKwh} onChange={set('batteryKwh')} />
        </div>
      </div>
      <div className="field-row">
        <div>
          <label className="field-label" htmlFor="plate">Plate (optional)</label>
          <input id="plate" className="input" placeholder="e.g. EV-1234" maxLength={20} value={form.plate} onChange={set('plate')} />
        </div>
        <div>
          <label className="field-label">Colour</label>
          <div className="swatches">
            {Object.entries(VEHICLE_COLORS).map(([key, hex]) => (
              <button
                key={key}
                className={`swatch ${form.color === key ? 'selected' : ''}`}
                style={{ background: hex }}
                onClick={() => setForm({ ...form, color: key })}
                aria-label={`Colour ${key}`}
              />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}
