import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext';
import { isPendingApprovalMessage } from '../context/authSession';
import { API_BASE_URL } from '../services/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, isDevPreviewEnabled, startPreviewSession } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const emailValue = email.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue);
    if (!emailValid) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setError('');
    if (!API_BASE_URL) {
      setError('Backend API is not configured for this deployment.');
      return;
    }
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailValue, password }),
      });

      if (response.status === 401) {
        let detail = '';
        try {
          const problem = await response.json();
          detail = problem.message || problem.error || '';
        } catch {
          // Keep a clear local error when no response body is available.
        }
        setError(isPendingApprovalMessage(detail)
          ? 'Registration is pending administrator approval, or this account is not active.'
          : 'Credentials do not match an authorized account.');
        return;
      }

      if (response.status === 403) {
        setError('Your account cannot access BloodBridge. Contact an administrator.');
        return;
      }

      if (!response.ok) {
        let serverMessage = '';
        try {
          const problem = await response.json();
          serverMessage = problem.message || problem.error || '';
        } catch {
          // Keep a clear local error when no response body is available.
        }
        setError(serverMessage || 'Login failed. Please check your details and try again.');
        return;
      }

      const data = await response.json();
      const session = login(data);
      navigate(HOME_BY_ROLE[session.roleKey] || '/', { replace: true });
    } catch (err) {
      if (err?.message === 'Invalid authentication response.') {
        setError('Login succeeded but the server response was incomplete. Please try again.');
      } else {
        setError('Unable to connect to the server. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand">
          <BrandLogo />
        </div>
        <h1 className="auth-title sheen-heading">Welcome back</h1>
        <p className="auth-subtitle">Sign in to the BloodBridge network to manage blood requests and inventory.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              className="form-control"
              type="email"
              required
              placeholder="you@hospital.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              className="form-control"
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <p style={{ margin: 0, textAlign: 'right' }}>
            <Link to="/password-help" className="link-button">Forgot password?</Link>
          </p>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%' }}
            disabled={loading}
          >
            <LogIn size={16} />
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {isDevPreviewEnabled && (
          <div style={{ marginTop: '20px', padding: '16px', border: '1px dashed var(--color-primary)', borderRadius: '8px', background: 'rgba(255,255,255,0.02)' }}>
            <p style={{ margin: '0 0 10px', fontSize: '0.8rem', fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Developer Preview (local only)
            </p>
            <p style={{ margin: '0 0 12px', fontSize: '0.85rem', color: 'var(--color-text)' }}>
              Open any dashboard with mock data — no login required. Changes are not saved to the real database.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { startPreviewSession('admin'); navigate('/dashboard'); }}>Admin</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { startPreviewSession('patient'); navigate('/patient/dashboard'); }}>Patient</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { startPreviewSession('hospital'); navigate('/hospital/dashboard'); }}>Hospital</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => { startPreviewSession('bloodbank'); navigate('/bloodbank/dashboard'); }}>Blood Bank</button>
            </div>
          </div>
        )}
        <p className="auth-switch" style={{ marginTop: isDevPreviewEnabled ? '16px' : undefined }}>
          New to BloodBridge?{' '}
          <Link to="/register">
            <button type="button" style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}>
              Create an institution account
            </button>
          </Link>
        </p>
      </div>
    </div>
  );
}
