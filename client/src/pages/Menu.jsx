import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Menu() {
  const { user } = useAuth();
  const isManager = user.role === 'manager';
  const [items, setItems] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', price: '' });
  const [prices, setPrices] = useState({});

  const load = useCallback(async () => {
    try {
      const d = await api(`/api/menu${isManager && showArchived ? '?includeArchived=true' : ''}`);
      setItems(d.items);
    } catch (e) {
      setError(e.message);
    }
  }, [isManager, showArchived]);

  useEffect(() => {
    load();
  }, [load]);

  // Runs an action, reloads the menu, and shows the server's message if it refuses.
  async function act(fn) {
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <h2>Menu</h2>
      {error && <p className="error">{error}</p>}

      {isManager && (
        <form
          className="card"
          style={{ marginBottom: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              await api('/api/menu', {
                method: 'POST',
                body: { name: form.name, price: Number(form.price) },
              });
              setForm({ name: '', price: '' });
            });
          }}
        >
          <div className="row">
            <label>
              New item
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label>
              Price (₹)
              <input type="number" min="0" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
            </label>
            <div><button>Add item</button></div>
          </div>
        </form>
      )}

      {isManager && (
        <label style={{ marginBottom: 12 }}>
          <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} style={{ width: 'auto', marginRight: 6 }} />
          Show archived items too
        </label>
      )}

      {!items && !error && <p className="muted">Loading...</p>}
      {items && (
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Price</th>
              <th>Status</th>
              {isManager && <th />}
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} style={i.archived ? { color: '#6b7280' } : undefined}>
                <td>{i.name}</td>
                <td>
                  {isManager && !i.archived ? (
                    <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        style={{ width: 100 }}
                        value={prices[i.id] ?? i.price}
                        onChange={(e) => setPrices({ ...prices, [i.id]: e.target.value })}
                      />
                      {prices[i.id] !== undefined && (
                        <button
                          onClick={() =>
                            act(async () => {
                              await api(`/api/menu/${i.id}`, { method: 'PATCH', body: { price: Number(prices[i.id]) } });
                              setPrices((p) => {
                                const next = { ...p };
                                delete next[i.id];
                                return next;
                              });
                            })
                          }
                        >
                          Save
                        </button>
                      )}
                    </span>
                  ) : (
                    `₹${i.price}`
                  )}
                </td>
                <td>{i.archived ? 'archived' : i.isAvailable ? 'available' : 'not available'}</td>
                {isManager && (
                  <td style={{ display: 'flex', gap: 8 }}>
                    {!i.archived && (
                      <button
                        className="secondary"
                        onClick={() => act(() => api(`/api/menu/${i.id}`, { method: 'PATCH', body: { isAvailable: !i.isAvailable } }))}
                      >
                        {i.isAvailable ? 'Mark unavailable' : 'Mark available'}
                      </button>
                    )}
                    <button
                      className="secondary"
                      onClick={() => act(() => api(`/api/menu/${i.id}/${i.archived ? 'restore' : 'archive'}`, { method: 'POST' }))}
                    >
                      {i.archived ? 'Restore' : 'Archive'}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}