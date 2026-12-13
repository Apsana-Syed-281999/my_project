import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';
import StationMap from '../components/StationMap.jsx';
import StationCard from '../components/StationCard.jsx';
import Empty from '../components/Empty.jsx';
import { stationDistance } from '../utils.js';

const SORTS = {
  nearest: (a, b) => stationDistance(a) - stationDistance(b),
  fastest: (a, b) => b.powerKw - a.powerKw,
  cheapest: (a, b) => a.pricePerKwh - b.pricePerKwh,
};

export default function Stations({ data, actions, loading }) {
  const [query, setQuery] = useState('');
  const [plug, setPlug] = useState('ALL');
  const [sort, setSort] = useState('nearest');
  const [onlyFree, setOnlyFree] = useState(false);
  const [selected, setSelected] = useState(null);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.stations
      .filter((s) => plug === 'ALL' || s.connectorType === plug)
      .filter((s) => !onlyFree || s.availableBays > 0)
      .filter((s) => !q || `${s.name} ${s.address} ${s.city}`.toLowerCase().includes(q))
      .sort(SORTS[sort]);
  }, [data.stations, query, plug, sort, onlyFree]);

  const select = (id) => {
    setSelected(id);
    document.getElementById(`station-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <label className="search">
          <Search size={17} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or street…" />
        </label>
        <div className="segmented">
          {['ALL', 'CCS', 'NACS'].map((p) => (
            <button key={p} className={plug === p ? 'selected' : ''} onClick={() => setPlug(p)}>{p === 'ALL' ? 'All plugs' : p}</button>
          ))}
        </div>
        <select className="input select-sm" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort stations">
          <option value="nearest">Nearest first</option>
          <option value="fastest">Fastest first</option>
          <option value="cheapest">Cheapest first</option>
        </select>
        <label className="toggle">
          <input type="checkbox" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} />
          <span className="toggle-ui" /> Free bays only
        </label>
      </div>

      <div className="stations-layout">
        <div className="card map-card">
          <StationMap stations={list} selectedId={selected} onSelect={select} />
        </div>
        <div className="station-list">
          {loading && !data.stations.length && [1, 2, 3].map((i) => <div className="card skeleton" key={i} />)}
          {!loading && list.length === 0 && (
            <Empty icon={MapPin} title="No stations match" text="Try another plug type or clear the search." />
          )}
          {list.map((s) => (
            <div id={`station-${s.id}`} key={s.id}>
              <StationCard station={s} selected={selected === s.id} onSelect={() => setSelected(s.id)} onBook={actions.book} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
