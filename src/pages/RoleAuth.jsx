import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext';
import { isPendingApprovalMessage } from '../context/authSession';
import { API_BASE_URL } from '../services/api';
import InstitutionalRegistration from './InstitutionalRegistration';

const ROLE_META = {
  patient: {
    title: 'Patient portal',
    subtitle: 'Sign in to track your own blood requisitions.',
    dashboard: '/patient/dashboard',
    home: '/patient/login',
    register: '/patient/register',
  },
  hospital: {
    title: 'Hospital portal',
    subtitle: 'Coordinate requisitions and view shared blood availability.',
    dashboard: '/hospital/dashboard',
    home: '/hospital/login',
    register: '/hospital/register',
  },
  bloodbank: {
    title: 'Blood bank portal',
    subtitle: 'Manage your own inventory and review incoming requests.',
    dashboard: '/bloodbank/dashboard',
    home: '/bloodbank/login',
    register: '/bloodbank/register',
  },
};

function roleMatches(roleKey, backendRole) {
  const role = String(backendRole || '').toLowerCase();
  if (roleKey === 'hospital') return role === 'hospital';
  if (roleKey === 'bloodbank') {
    return role === 'government_blood_bank'
      || role === 'private_blood_bank'
      || role === 'bloodbank'
      || role === 'blood_bank';
  }
  if (roleKey === 'patient') return role === 'patient';
  return false;
}

async function responseMessage(response, fallback) {
  try {
    const body = await response.json();
    return body.message || body.error || fallback;
  } catch {
    return fallback;
  }
}

export default function RoleAuth({ roleKey, mode = 'login' }) {
  const meta = ROLE_META[roleKey] || ROLE_META.patient;
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const isLogin = mode === 'login';

  if (!isLogin) {
    return <InstitutionalRegistration roleKey={roleKey} meta={meta} />;
  }

  const submitLogin = async (event) => {
    event.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid registered email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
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
        body: JSON.stringify({ email: trimmedEmail, password }),
      });

      if (response.status === 401) {
        const detail = await responseMessage(response, '');
        setError(isPendingApprovalMessage(detail)
          ? 'Registration is pending administrator approval, or this account is not active.'
          : 'Credentials do not match an authorized account for this portal.');
        return;
      }
      if (response.status === 403) {
        setError('This account cannot access this portal. Contact an administrator.');
        return;
      }
      if (!response.ok) {
        setError(await responseMessage(response, 'Sign in failed. Please try again.'));
        return;
      }

      const data = await response.json();
      if (!roleMatches(roleKey, data.user?.role)) {
        setError(`Credentials do not match an account for this portal.`);
        return;
      }

      const session = login(data);
      navigate(HOME_BY_ROLE[session.roleKey] || meta.dashboard, { replace: true });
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
        <div className="auth-card-brand"><BrandLogo /></div>
        <h1 className="auth-title sheen-heading">Sign in — {meta.title}</h1>
        <p className="auth-subtitle">{meta.subtitle}</p>

        <form className="auth-form" onSubmit={submitLogin}>
          <div className="form-group">
            <label className="form-label" htmlFor="role-email">Registered email</label>
            <input
              id="role-email"
              className="form-control"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="role-password">Password</label>
            <input
              id="role-password"
              className="form-control"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <p style={{ margin: 0, textAlign: 'right' }}>
            <Link to="/password-help" className="link-button">Forgot password?</Link>
          </p>
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <ShieldCheck size={16} />
            {loading ? 'Signing in...' : 'Sign in securely'}
          </button>
        </form>

        <p className="auth-switch">
          <Link to={meta.register}>
            <button type="button" className="link-button">
              Register for this portal
            </button>
          </Link>
          {' · '}
          <Link to="/">
            <button type="button" className="link-button"><ArrowLeft size={13} /> Main site</button>
          </Link>
        </p>
      </div>
    </div>
  );
}
