import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext';
import { DEMO_ROLES, demoRoleById, isPendingApprovalMessage } from '../context/authSession';
import { API_BASE_URL } from '../services/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const [roleId, setRoleId] = useState(DEMO_ROLES[0].id);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [realAccount, setRealAccount] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, startPreviewSession } = useAuth();

  const selected = demoRoleById(roleId) || DEMO_ROLES[0];

  const handleSubmit = async (event) => {
    event.preventDefault();
    const emailValue = email.trim();
    if (!EMAIL_PATTERN.test(emailValue)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter a password.');
      return;
    }
    setError('');

    // Sample access: any non-empty password opens the selected dashboard with
    // isolated sample data. It never calls the backend and never stores a token.
    if (!realAccount) {
      const previewUser = startPreviewSession(roleId, emailValue);
      if (!previewUser) {
        setError('Sample access is not available in this deployment.');
        return;
      }
      navigate(selected.dashboard, { replace: true });
      return;
    }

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
          // Keep a clear local error when no body is available.
        }
        setError(isPendingApprovalMessage(detail)
          ? 'Registration is pending administrator approval, or this account is not active.'
          : 'Email or password is incorrect for a registered account.');
        return;
      }
      if (!response.ok) {
        setError('Sign in failed. Please check your details and try again.');
        return;
      }
      const data = await response.json();
      const session = login(data);
      navigate(HOME_BY_ROLE[session.roleKey] || '/', { replace: true });
    } catch {
      setError('Unable to connect to the server. Please try again later.');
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
        <h1 className="auth-title sheen-heading">Welcome to BloodBridge</h1>
        <p className="auth-subtitle">Select your role and sign in.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-role">Role</label>
            <select id="login-role" className="form-control" value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              {DEMO_ROLES.map((role) => (
                <option key={role.id} value={role.id}>{role.label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              className="form-control"
              type="email"
              required
              autoComplete="email"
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
              autoComplete={realAccount ? 'current-password' : 'off'}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <div className="form-error" role="alert">{error}</div>}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <LogIn size={16} />
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch" style={{ marginTop: 14 }}>
          <button type="button" className="link-button" onClick={() => { setRealAccount((v) => !v); setError(''); }}>
            {realAccount ? 'Use sample access' : 'Registered account? Sign in here'}
          </button>
        </p>

        <p className="auth-switch">
          New to BloodBridge?{' '}
          <Link to="/register">
            <button type="button" style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}>
              Create an institution account
            </button>
          </Link>
        </p>
        <p className="auth-switch">
          <Link to="/"><button type="button" className="link-button">Back to home</button></Link>
        </p>
      </div>
    </div>
  );
}
