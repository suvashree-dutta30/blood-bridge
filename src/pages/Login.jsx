import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROLE_ACCOUNTS } from '../data/mockData';

const HOME_BY_ROLE = {
  admin: '/dashboard',
  patient: '/patient/dashboard',
  hospital: '/hospital/dashboard',
  bloodbank: '/bloodbank/dashboard',
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleSubmit = (e) => {
    e.preventDefault();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailValid) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setError('');
    const account = ROLE_ACCOUNTS.find((a) => a.email === email && a.password === password);
    if (!account) {
      setError('Credentials do not match an authorized account.');
      return;
    }
    login({
      ...account,
      role: account.roleLabel,
      institutionName: account.name,
    });
    navigate(HOME_BY_ROLE[account.roleKey] || '/dashboard');
  };

  const fillAccount = (account) => {
    setEmail(account.email);
    setPassword(account.password);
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
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            <LogIn size={16} />
            Sign In
          </button>
        </form>

        <div className="auth-accounts">
          <div className="auth-accounts-title">Network access accounts — click to autofill</div>
          <div className="auth-accounts-grid">
            {ROLE_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="auth-accounts-account"
                onClick={() => fillAccount(account)}
              >
                <div className="auth-accounts-role">{account.role}</div>
                <div className="auth-accounts-email">{account.email}</div>
              </button>
            ))}
          </div>
        </div>

        <p className="auth-switch">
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
