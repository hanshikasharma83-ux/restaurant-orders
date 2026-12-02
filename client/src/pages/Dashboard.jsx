import { useEffect, useState } from 'react';
import { api } from '../api';

const STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'served', 'cancelled'];

export default function Dashboard() {
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/dashboard').then(setD).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!d) return <p className="muted">Loading...</p>;

  const h = d.headline;
  const max = Math.max(1, ...d.servedPerDay.map((x) => x.count));

  return (
    <div>
      <h2>Dashboard</h2>
      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card"><div className="muted">Open orders</div><div className="stat">{h.openOrders}</div></div>
        <div className="card"><div className="muted">Placed today</div><div className="stat">{h.placedToday}</div></div>
        <div className="card"><div className="muted">Served today</div><div className="stat">{h.servedToday}</div></div>
        <div className="card"><div className="muted">Revenue today</div><div className="stat">₹{h.revenueToday.toFixed(2)}</div></div>
      </div>

      <div className="grid" style={{ marginBottom: 16 }}>
        <div className="card">
          <h3>Orders by status</h3>
          {STATUSES.map((s) => (
            <p key={s} style={{ margin: '0 0 6px' }}>
              <span className={`pill ${s}`}>{s}</span> {d.byStatus[s]}
            </p>
          ))}
        </div>
        <div className="card">
          <h3>Orders by waiter</h3>
          {d.byWaiter.length === 0 && <p className="muted">No orders yet.</p>}
          {d.byWaiter.map((w) => (
            <p key={w.waiterId} style={{ margin: '0 0 6px' }}>{w.name}: {w.orders}</p>
          ))}
        </div>
      </div>

      <div className="card">
        <h3>Orders served per day (last 14 days)</h3>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 170, paddingTop: 10 }}>
          {d.servedPerDay.map((day) => (
            <div key={day.date} style={{ flex: 1, textAlign: 'center', fontSize: 11 }}>
              <div>{day.count}</div>
              <div
                title={`${day.date}: ${day.count}`}
                style={{
                  background: 'var(--brand)',
                  height: Math.max(2, (day.count / max) * 110),
                  borderRadius: 3,
                }}
              />
              <div className="muted">{day.date.slice(5)}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}