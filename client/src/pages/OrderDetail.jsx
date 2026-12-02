import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'served'];

// Turns one timeline row into a sentence a person can read.
function describe(e) {
  const d = e.details || {};
  switch (e.type) {
    case 'order_created': return `created the order for table ${d.tableNumber}`;
    case 'status_changed': return `changed the status from ${d.from} to ${d.to}`;
    case 'line_added': return `added ${d.quantity} x ${d.itemName}${d.instructions ? ` (${d.instructions})` : ''}`;
    case 'line_voided': return `voided ${d.quantity} x ${d.itemName}: ${d.reason}`;
    case 'note_added': return `added a note: ${d.text}`;
    case 'collaborator_added': return `added ${d.name} to the order`;
    case 'collaborator_removed': return `removed ${d.name} from the order`;
    case 'alert_acknowledged': return `acknowledged the slow-order alert (open for ${d.minutesOpen} min)`;
    case 'order_archived': return 'archived the order';
    case 'order_restored': return 'restored the order';
    default: return e.type;
  }
}

export default function OrderDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [events, setEvents] = useState([]);
  const [menu, setMenu] = useState([]);
  const [people, setPeople] = useState([]);
  const [error, setError] = useState('');
  const [line, setLine] = useState({ menuItemId: '', quantity: 1, instructions: '' });
  const [note, setNote] = useState('');
  const [voidFor, setVoidFor] = useState(null);
  const [reason, setReason] = useState('');
  const [newWaiter, setNewWaiter] = useState('');

  const load = useCallback(async () => {
    try {
      const [o, t] = await Promise.all([
        api(`/api/orders/${id}`),
        api(`/api/orders/${id}/timeline`),
      ]);
      setOrder(o.order);
      setEvents(t.events);
    } catch (e) {
      setError(e.message);
    }
  }, [id]);

  useEffect(() => {
    load();
    api('/api/menu').then((d) => setMenu(d.items.filter((i) => i.isAvailable))).catch(() => {});
    api('/api/auth/users').then((d) => setPeople(d.users)).catch(() => {});
  }, [load]);

  // Every button runs through here: do the action, reload, and show the
  // server's own message if it refuses (for example a move that is not allowed).
  async function act(fn) {
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!order) {
    return error ? <p className="error">{error}</p> : <p className="muted">Loading...</p>;
  }

  const nameOf = (uid) => (people.find((p) => p.id === uid) || {}).name || 'Unknown';
  const canManageTeam = user.role === 'manager' || order.primaryWaiter === user.id;
  const next = FLOW[FLOW.indexOf(order.status) + 1];
  const finished = ['served', 'cancelled'].includes(order.status);
  const addable = people.filter(
    (p) =>
      p.role === 'waiter' &&
      p.id !== order.primaryWaiter &&
      !order.collaborators.includes(p.id)
  );

  function post(path, body) {
    return api(`/api/orders/${id}${path}`, { method: 'POST', body });
  }

  return (
    <div>
      <p><Link to="/orders">&larr; All orders</Link></p>
      <h2>
        Table {order.tableNumber} <span className={`pill ${order.status}`}>{order.status}</span>
        {order.archived && <span className="pill"> archived</span>}
      </h2>
      <p className="muted">
        Waiter: {nameOf(order.primaryWaiter)}
        {order.collaborators.length > 0 && ` | Also on this order: ${order.collaborators.map(nameOf).join(', ')}`}
      </p>
      {error && <p className="error">{error}</p>}

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row" style={{ alignItems: 'center' }}>
          <strong>Total: ₹{order.total.toFixed(2)}</strong>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            {next && (
              <button onClick={() => act(() => post('/status', { status: next }))}>
                Move to {next}
              </button>
            )}
            {['placed', 'accepted'].includes(order.status) && (
              <button className="danger" onClick={() => act(() => post('/status', { status: 'cancelled' }))}>
                Cancel order
              </button>
            )}
            <button
              className="secondary"
              onClick={() => act(() => post(order.archived ? '/restore' : '/archive'))}
            >
              {order.archived ? 'Restore' : 'Archive'}
            </button>
          </div>
        </div>
      </div>

      <h3>Items</h3>
      <table style={{ marginBottom: 16 }}>
        <thead>
          <tr>
            <th>Item</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Instructions</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {order.lines.length === 0 && (
            <tr><td colSpan="5" className="muted">No items yet.</td></tr>
          )}
          {order.lines.map((l) => (
            <tr key={l.id} style={l.voided ? { textDecoration: 'line-through', color: '#6b7280' } : undefined}>
              <td>{l.itemName}</td>
              <td>{l.quantity}</td>
              <td>₹{(l.unitPrice * l.quantity).toFixed(2)}</td>
              <td>{l.instructions || '-'}{l.voided && ` (void: ${l.voidReason})`}</td>
              <td style={{ textDecoration: 'none' }}>
                {!l.voided && !finished && (
                  voidFor === l.id ? (
                    <span style={{ display: 'flex', gap: 6 }}>
                      <input
                        placeholder="Reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <button
                        className="danger"
                        onClick={() =>
                          act(async () => {
                            await post(`/lines/${l.id}/void`, { reason });
                            setVoidFor(null);
                            setReason('');
                          })
                        }
                      >
                        Void
                      </button>
                    </span>
                  ) : (
                    <button className="secondary" onClick={() => { setVoidFor(l.id); setReason(''); }}>
                      Void
                    </button>
                  )
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!finished && (
        <form
          className="card"
          style={{ marginBottom: 16 }}
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              await post('/lines', {
                menuItemId: line.menuItemId,
                quantity: Number(line.quantity),
                instructions: line.instructions,
              });
              setLine({ menuItemId: '', quantity: 1, instructions: '' });
            });
          }}
        >
          <div className="row">
            <label>
              Item
              <select
                value={line.menuItemId}
                onChange={(e) => setLine({ ...line, menuItemId: e.target.value })}
                required
              >
                <option value="">Choose...</option>
                {menu.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} (₹{m.price})</option>
                ))}
              </select>
            </label>
            <label>
              Quantity
              <input
                type="number"
                min="1"
                max="99"
                value={line.quantity}
                onChange={(e) => setLine({ ...line, quantity: e.target.value })}
              />
            </label>
            <label>
              Instructions
              <input
                value={line.instructions}
                onChange={(e) => setLine({ ...line, instructions: e.target.value })}
                placeholder="e.g. no onions"
              />
            </label>
            <div><button>Add item</button></div>
          </div>
        </form>
      )}

      <div className="grid" style={{ marginBottom: 16 }}>
        <form
          className="card"
          onSubmit={(e) => {
            e.preventDefault();
            act(async () => {
              await post('/notes', { text: note });
              setNote('');
            });
          }}
        >
          <h3>Add a note</h3>
          <textarea rows="3" value={note} onChange={(e) => setNote(e.target.value)} required />
          <button style={{ marginTop: 8 }}>Add note</button>
        </form>

        <div className="card">
          <h3>Waiters on this order</h3>
          <p className="muted">Primary: {nameOf(order.primaryWaiter)}</p>
          {order.collaborators.map((c) => (
            <p key={c}>
              {nameOf(c)}{' '}
              {canManageTeam && (
                <button
                  className="link"
                  onClick={() =>
                    act(() => api(`/api/orders/${id}/collaborators/${c}`, { method: 'DELETE' }))
                  }
                >
                  remove
                </button>
              )}
            </p>
          ))}
          {canManageTeam && addable.length > 0 && (
            <div style={{ display: 'flex', gap: 8 }}>
              <select value={newWaiter} onChange={(e) => setNewWaiter(e.target.value)}>
                <option value="">Add a waiter...</option>
                {addable.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <button
                disabled={!newWaiter}
                onClick={() =>
                  act(async () => {
                    await post('/collaborators', { userId: newWaiter });
                    setNewWaiter('');
                  })
                }
              >
                Add
              </button>
            </div>
          )}
        </div>
      </div>

      <h3>History</h3>
      <div className="card">
        {events.map((e) => (
          <p key={e.id} style={{ margin: '0 0 8px' }}>
            <span className="muted">{new Date(e.at).toLocaleString()}</span> — <strong>{e.actor}</strong>{' '}
            {describe(e)}
          </p>
        ))}
      </div>
    </div>
  );
}