import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';

const STATUSES = ['placed', 'accepted', 'preparing', 'ready', 'served', 'cancelled'];

export default function Orders() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    q: '',
    status: '',
    from: '',
    to: '',
    sort: 'createdAt',
    dir: 'desc',
    archived: false,
  });
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [table, setTable] = useState('');

  function change(name, value) {
    setFilters((f) => ({ ...f, [name]: value }));
    setPage(1);
  }

  // Every search, filter, sort and page change is sent to the server. The page
  // never filters the list itself, so it only ever holds one page of orders.
  useEffect(() => {
    const params = new URLSearchParams({
      page,
      limit: 10,
      sort: filters.sort,
      dir: filters.dir,
    });
    if (filters.q.trim()) params.set('q', filters.q.trim());
    if (filters.status) params.set('status', filters.status);
    if (filters.from) params.set('from', filters.from);
    if (filters.to) params.set('to', filters.to);
    if (filters.archived) params.set('archived', 'true');

    let stale = false;
    const timer = setTimeout(() => {
      setError('');
      api(`/api/orders?${params}`)
        .then((d) => {
          if (!stale) setData(d);
        })
        .catch((e) => {
          if (!stale) setError(e.message);
        });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [filters, page]);

  async function createOrder(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/api/orders', { method: 'POST', body: { tableNumber: table } });
      navigate(`/orders/${d.order.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <h2>Orders</h2>

      <form className="card" onSubmit={createOrder} style={{ marginBottom: 16 }}>
        <div className="row">
          <label>
            New order: table number
            <input value={table} onChange={(e) => setTable(e.target.value)} placeholder="e.g. 5" required />
          </label>
          <div>
            <button>Start order</button>
          </div>
        </div>
      </form>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="row">
          <label>
            Search table
            <input value={filters.q} onChange={(e) => change('q', e.target.value)} placeholder="Table number" />
          </label>
          <label>
            Status
            <select value={filters.status} onChange={(e) => change('status', e.target.value)}>
              <option value="">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            From
            <input type="date" value={filters.from} onChange={(e) => change('from', e.target.value)} />
          </label>
          <label>
            To
            <input type="date" value={filters.to} onChange={(e) => change('to', e.target.value)} />
          </label>
          <label>
            Sort by
            <select value={filters.sort} onChange={(e) => change('sort', e.target.value)}>
              <option value="createdAt">Time placed</option>
              <option value="status">Status</option>
              <option value="tableNumber">Table number</option>
            </select>
          </label>
          <label>
            Order
            <select value={filters.dir} onChange={(e) => change('dir', e.target.value)}>
              <option value="desc">Newest or highest first</option>
              <option value="asc">Oldest or lowest first</option>
            </select>
          </label>
        </div>
        <label style={{ marginTop: 8, marginBottom: 0 }}>
          <input
            type="checkbox"
            checked={filters.archived}
            onChange={(e) => change('archived', e.target.checked)}
            style={{ width: 'auto', marginRight: 6 }}
          />
          Show archived orders instead
        </label>
      </div>

      {error && <p className="error">{error}</p>}
      {!data && !error && <p className="muted">Loading...</p>}

      {data && (
        <>
          <table>
            <thead>
              <tr>
                <th>Table</th>
                <th>Status</th>
                <th>Waiter</th>
                <th>Lines</th>
                <th>Total</th>
                <th>Placed</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {data.orders.length === 0 && (
                <tr>
                  <td colSpan="7" className="muted">No orders match.</td>
                </tr>
              )}
              {data.orders.map((o) => (
                <tr key={o.id}>
                  <td>{o.tableNumber}</td>
                  <td><span className={`pill ${o.status}`}>{o.status}</span></td>
                  <td>
                    {o.primaryWaiter ? o.primaryWaiter.name : '-'}
                    {o.collaboratorCount > 0 && <span className="muted"> +{o.collaboratorCount}</span>}
                  </td>
                  <td>{o.lineCount}</td>
                  <td>₹{o.total.toFixed(2)}</td>
                  <td>{new Date(o.createdAt).toLocaleString()}</td>
                  <td><Link to={`/orders/${o.id}`}>Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="row" style={{ marginTop: 12, alignItems: 'center' }}>
            <span className="muted">
              Page {data.page} of {data.totalPages} ({data.total} orders)
            </span>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button className="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </button>
              <button className="secondary" disabled={page >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}