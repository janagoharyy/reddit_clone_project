import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import PasswordInput from "../components/PasswordInput";


export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    setBusy(true);
    setError('');

    try {
      await login(identifier.trim(), password);

      navigate('/');

    } catch (err) {
      setError(errMsg(err));

    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card auth-card">

      <h2>Log in</h2>

      <form onSubmit={handleSubmit}>

        <label htmlFor="identifier">
          Username or Email
        </label>

        <input
          id="identifier"
          type="text"
          placeholder="Enter username or email"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
          required
        />

        <label htmlFor="password">Password</label>

        <PasswordInput
          id="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        {error && (
          <div className="error">{error}</div>
        )}

        <button
          type="submit"
          className="btn"
          disabled={busy}
        >
          {busy ? 'Logging in...' : 'Log in'}
        </button>

      </form>

      <p className="muted">
        New here? <Link to="/register">Sign up</Link>
      </p>

    </div>
  );
}