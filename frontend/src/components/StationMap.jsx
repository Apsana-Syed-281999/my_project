import { Navigation } from 'lucide-react';
import { HOME, availability } from '../utils.js';

// Stylised city map: stations are plotted from their real latitude/longitude.
export default function StationMap({ stations, selectedId, onSelect }) {
  if (!stations.length) return <div className="map map-empty">No stations to show</div>;
  const points = [...stations.map((s) => ({ lat: s.latitude, lng: s.longitude })), HOME];
  const lats = points.map((p) => p.lat);
  const lngs = points.map((p) => p.lng);
  const pad = 0.006;
  const minLat = Math.min(...lats) - pad, maxLat = Math.max(...lats) + pad;
  const minLng = Math.min(...lngs) - pad, maxLng = Math.max(...lngs) + pad;
  const x = (lng) => ((lng - minLng) / (maxLng - minLng || 1)) * 100;
  const y = (lat) => (1 - (lat - minLat) / (maxLat - minLat || 1)) * 100;

  return (
    <div className="map">
      <svg className="map-roads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M-5 72 C 25 64, 45 80, 105 58" />
        <path d="M18 -5 C 24 30, 12 60, 30 105" />
        <path d="M-5 30 L 105 38" className="minor" />
        <path d="M62 -5 C 58 40, 75 70, 70 105" className="minor" />
        <path d="M-5 92 C 40 86, 60 96, 105 88" className="river" />
      </svg>
      {stations.map((s) => {
        const status = availability(s).key;
        return (
          <button
            key={s.id}
            className={`pin pin-${status} ${selectedId === s.id ? 'pin-active' : ''}`}
            style={{ left: `${x(s.longitude)}%`, top: `${y(s.latitude)}%` }}
            onClick={() => onSelect(s.id)}
            aria-label={`${s.name}, ${s.availableBays} bays free`}
          >
            <span className="pin-dot"><span className="pin-kw">{Math.round(s.powerKw)}</span></span>
            <span className="pin-label">{s.name}</span>
          </button>
        );
      })}
      <div className="you" style={{ left: `${x(HOME.lng)}%`, top: `${y(HOME.lat)}%` }}>
        <Navigation size={12} fill="currentColor" />
      </div>
      <div className="map-legend">
        <span><i className="dot open" /> Available</span>
        <span><i className="dot low" /> Filling up</span>
        <span><i className="dot full" /> Full</span>
      </div>
    </div>
  );
}
