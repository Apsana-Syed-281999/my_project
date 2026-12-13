import { Clock, MapPin, Star, Zap } from 'lucide-react';
import { availability, money, speedTier, stationDistance } from '../utils.js';

export default function StationCard({ station, onBook, selected, onSelect, compact = false }) {
  const tier = speedTier(station.powerKw);
  const avail = availability(station);
  const pct = station.totalBays ? (station.availableBays / station.totalBays) * 100 : 0;
  return (
    <article className={`station-card ${selected ? 'selected' : ''} ${compact ? 'compact' : ''}`} onClick={onSelect}>
      <div className="station-top">
        <span className={`speed-badge ${tier.key}`}><Zap size={15} fill="currentColor" /></span>
        <div className="station-name">
          <h3>{station.name}</h3>
          <p><MapPin size={13} /> {station.address} · {stationDistance(station).toFixed(1)} mi</p>
        </div>
        <span className="rating"><Star size={12} fill="currentColor" /> {station.rating.toFixed(1)}</span>
      </div>

      <div className="station-specs">
        <div><small>Power</small><b>{station.powerKw} kW</b></div>
        <div><small>Plug</small><b>{station.connectorType}</b></div>
        <div><small>Price</small><b>{money(station.pricePerKwh)}<i>/kWh</i></b></div>
      </div>

      <div className="bays">
        <div className="bays-label">
          <span className={`avail ${avail.key}`}>{avail.label}</span>
          <span>{station.availableBays} of {station.totalBays} bays free</span>
        </div>
        <div className="bays-track"><span className={avail.key} style={{ width: `${pct}%` }} /></div>
      </div>

      {!compact && (
        <div className="station-foot">
          <div className="amenities">
            <span><Clock size={12} /> {station.openHours}</span>
            {station.amenities?.split(',').slice(0, 2).map((a) => <span key={a}>{a}</span>)}
          </div>
          <button
            className="btn btn-primary btn-sm"
            disabled={station.availableBays === 0}
            onClick={(e) => {
              e.stopPropagation();
              onBook(station);
            }}
          >
            {station.availableBays === 0 ? 'Full' : 'Book bay'}
          </button>
        </div>
      )}
    </article>
  );
}
