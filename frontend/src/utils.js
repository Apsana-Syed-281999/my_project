// Small helpers shared by the UI.

export const HOME = { lat: 42.3405, lng: -83.052 }; // "You are here" for distances (downtown Detroit)

export function distanceMiles(a, b) {
  const R = 3958.8;
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const stationDistance = (s) => distanceMiles(HOME, { lat: s.latitude, lng: s.longitude });
export const money = (n) => `$${Number(n || 0).toFixed(2)}`;
export const kwh = (n, digits = 1) => `${Number(n || 0).toFixed(digits)} kWh`;

const pad = (n) => String(n).padStart(2, '0');

export const formatTime = (v) => new Date(v).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export const shortDate = (v) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const longDate = (v) => new Date(v).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

export function relativeDay(v) {
  const d = new Date(v);
  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return longDate(d);
}

export function timeAgo(v) {
  const s = Math.max(0, (Date.now() - new Date(v).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export const firstName = (name = '') => name.trim().split(/\s+/)[0] || 'there';
export const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'CW';

export function speedTier(kw) {
  if (kw >= 250) return { key: 'ultra', label: 'Ultra-fast' };
  if (kw >= 150) return { key: 'rapid', label: 'Rapid' };
  if (kw >= 100) return { key: 'fast', label: 'Fast' };
  return { key: 'standard', label: 'Standard' };
}

export function availability(station) {
  if (station.availableBays === 0) return { key: 'full', label: 'Full' };
  if (station.availableBays / station.totalBays <= 0.3) return { key: 'low', label: 'Filling up' };
  return { key: 'open', label: 'Available' };
}

// Same formula the booking service uses, so the price shown matches the booking.
export function estimateCharge(station, vehicle, minutes) {
  if (!station || !vehicle) return { kwh: 0, cost: 0 };
  const energy = Math.min(vehicle.batteryKwh * 0.8, station.powerKw * 0.7 * (minutes / 60));
  return { kwh: energy, cost: energy * station.pricePerKwh };
}

// Live energy for a running session, smoothed between server polls.
export function liveEnergy(session, fetchedAt, now) {
  if (!session) return 0;
  if (session.status !== 'CHARGING') return session.energyKwh;
  const extra = (session.averagePowerKw * session.speedFactor * Math.max(0, now - fetchedAt)) / 1000 / 3600;
  return Math.min(session.targetKwh, session.liveEnergyKwh + extra);
}

export function timeSlots(day) {
  const slots = [];
  const soon = Date.now() + 5 * 60 * 1000;
  for (let m = 0; m < 24 * 60; m += 15) {
    const h = Math.floor(m / 60);
    const min = m % 60;
    if (day === 'today') {
      const t = new Date();
      t.setHours(h, min, 0, 0);
      if (t.getTime() < soon) continue;
    } else if (h < 6) {
      continue;
    }
    slots.push(`${pad(h)}:${pad(min)}`);
  }
  return slots;
}

export function slotLabel(slot) {
  const [h, m] = slot.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return formatTime(d);
}

export const VEHICLE_COLORS = {
  volt: '#3cf0a0',
  sky: '#38bdf8',
  violet: '#a78bfa',
  amber: '#fbbf24',
  rose: '#fb7185',
};
