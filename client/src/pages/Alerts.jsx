import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Alerts() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData(await api('/api/alerts'));
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  async function acknowledge(orderId) {
    setError('');
    try {
      await api(`/api/alerts/${orderId}/acknowledge`, { method: 'POST' });
    } catch (e) {
      setError(e.message);
    }
    await load();
  }

  return (
    <div>
      <h2>Slow-order alerts</h2>
      {data && (
        <p className="muted">
          Orders open for more than {data.settings.slowMinutes} minutes without reaching Ready. An
          acknowledged alert comes back after {data.settings.repeatMinutes} minutes if the order is
          still not Ready.
        </p>
      )}
      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading...</p>}
      {data && (
        <table>
          <thead>
            <tr>
              <th>Table</th>
              <th>Status</th>
              <th>Waiter</th>
              <th>Open for</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {data.alerts.length === 0 && (
              <tr><td colSpan="5" className="muted">No slow orders right now.</td></tr>
            )}
            {data.alerts.map((a) => (
              <tr key={a.orderId}>
                <td>{a.tableNumber}</td>
                <td><span className={`pill ${a.status}`}>{a.status}</span></td>
                <td>{a.primaryWaiter || '-'}</td>
                <td>{a.minutesOpen} min</td>
                <td style={{ display: 'flex', gap: 8 }}>
                  <Link to={`/orders/${a.orderId}`}>Open</Link>
                  <button onClick={() => acknowledge(a.orderId)}>Acknowledge</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}