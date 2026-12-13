import { useEffect, useState } from 'react';
import { Mail, MapPin, Phone, Save, ShieldCheck, User } from 'lucide-react';
import { api } from '../api.js';
import { initials, longDate } from '../utils.js';

export default function Profile({ user, data, busy, actions }) {
  const [form, setForm] = useState({ fullName: user.fullName || '', phone: user.phone || '', city: user.city || '' });
  const [me, setMe] = useState(user);

  useEffect(() => {
    api('/api/users/me')
      .then((u) => {
        setMe(u);
        setForm({ fullName: u.fullName || '', phone: u.phone || '', city: u.city || '' });
      })
      .catch(() => {});
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const save = async (e) => {
    e.preventDefault();
    const u = await actions.saveProfile(form);
    if (u) setMe(u);
  };

  return (
    <div className="grid-2 wide-right">
      <div className="card profile-card">
        <span className="avatar xl">{initials(me.fullName)}</span>
        <h3>{me.fullName}</h3>
        <p className="muted">{me.email}</p>
        <div className="profile-facts">
          <div><small>Member since</small><b>{me.createdAt ? longDate(me.createdAt) : '—'}</b></div>
          <div><small>Vehicles</small><b>{data.vehicles.length}</b></div>
          <div><small>Sessions</small><b>{data.stats?.sessions ?? 0}</b></div>
        </div>
        <div className="secure-note"><ShieldCheck size={16} /> Password stored as a BCrypt hash</div>
      </div>

      <form className="card form-card" onSubmit={save}>
        <div className="card-head"><div><h3>Personal details</h3><p className="muted">Saved to the user service database</p></div></div>
        <label className="field">
          <span>Full name</span>
          <div className="input-icon"><User size={16} /><input className="input" value={form.fullName} onChange={set('fullName')} required /></div>
        </label>
        <label className="field">
          <span>Email</span>
          <div className="input-icon"><Mail size={16} /><input className="input" value={me.email} disabled /></div>
        </label>
        <div className="field-row">
          <label className="field">
            <span>Phone</span>
            <div className="input-icon"><Phone size={16} /><input className="input" value={form.phone} onChange={set('phone')} placeholder="+1 555 000 0000" /></div>
          </label>
          <label className="field">
            <span>City</span>
            <div className="input-icon"><MapPin size={16} /><input className="input" value={form.city} onChange={set('city')} placeholder="Detroit, MI" /></div>
          </label>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" disabled={busy || !form.fullName.trim()}><Save size={16} /> Save changes</button>
        </div>
      </form>
    </div>
  );
}
