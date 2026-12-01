import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

const DEMO = [
  { label: 'Manager', email: 'manager@demo.com', password: 'Manager@123' },
  { label: 'Waiter 1', email: 'waiter1@demo.com', password: 'Waiter@123' },
  { label: 'Waiter 2', email: 'waiter2@demo.com', password: 'Waiter@123' },
];

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <form className="card" onSubmit={submit}>
        <h1>Restaurant Orders</h1>
        <label>
          Email
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
        </label>
        <label>
          Password
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required />
        </label>
        {error && <p className="error">{error}</p>}
        <button disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>

        <div className="demo">
          <p>Demo accounts (click to fill in):</p>
          {DEMO.map((d) => (
            <button
              type="button"
              className="secondary"
              key={d.label}
              onClick={() => {
                setEmail(d.email);
                setPassword(d.password);
              }}
            >
              {d.label}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}