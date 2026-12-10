import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { ROLE_ACCOUNTS, BLOOD_BANKS } from '../data/mockData';

const ROLE_META = {
  patient: {
    title: 'Patient portal',
    subtitle: 'Submit a blood requisition and track your request.',
    dashboard: '/patient/dashboard',
    home: '/patient/login',
  },
  hospital: {
    title: 'Hospital portal',
    subtitle: 'Coordinate requisitions and view shared blood availability.',
    dashboard: '/hospital/dashboard',
    home: '/hospital/login',
  },
  bloodbank: {
    title: 'Blood bank portal',
    subtitle: 'Manage your own inventory and review incoming requests.',
    dashboard: '/bloodbank/dashboard',
    home: '/bloodbank/login',
  },
};

export default function RoleAuth({ roleKey, mode = 'login' }) {
  const meta = ROLE_META[roleKey];
  const navigate = useNavigate();
  const { login } = useAuth();
  const [bankType, setBankType] = useState('government');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const accounts = ROLE_ACCOUNTS.filter(
    (account) => account.roleKey === roleKey && (roleKey !== 'bloodbank' || account.bankType === bankType)
  );

  const submitLogin = (event) => {
    event.preventDefault();
    const account = accounts.find((a) => a.email === email && a.password === password);
    if (!account) {
      setError('Credentials do not match an account for this portal.');
      return;
    }
    login({
      ...account,
      role: account.roleLabel,
      roleLabel: account.roleLabel,
      institutionName: account.name,
    });
    setError('');
    navigate(meta.dashboard);
  };

  const submitRegister = (event) => {
    event.preventDefault();
    if (name.trim().length < 3 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
      setError('Enter a valid name, email address, and a password of at least 6 characters.');
      return;
    }
    const bank = roleKey === 'bloodbank'
      ? BLOOD_BANKS.find((b) => b.type === bankType)
      : null;
    login({
      roleKey,
      role: bank ? `${bankType === 'government' ? 'Government' : 'Private'} Blood Bank` : meta.title,
      roleLabel: meta.title,
      name: name.trim(),
      email,
      institutionName: name.trim(),
      ownerId: bank?.id || email,
      bankId: bank?.id,
      bankType: bank?.type,
    });
    setError('');
    navigate(meta.dashboard);
  };

  const isLogin = mode === 'login';

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand"><BrandLogo /></div>
        <h1 className="auth-title sheen-heading">{isLogin ? `Sign in — ${meta.title}` : `Register — ${meta.title}`}</h1>
        <p className="auth-subtitle">{meta.subtitle}</p>

        <form className="auth-form" onSubmit={isLogin ? submitLogin : submitRegister}>
          {roleKey === 'bloodbank' && (
            <div className="form-group">
              <label className="form-label" htmlFor="bank-type">Bank panel</label>
              <select id="bank-type" className="form-control" value={bankType} onChange={(e) => { setBankType(e.target.value); setEmail(''); }}>
                <option value="government">Government Blood Banks</option>
                <option value="private">Private Blood Banks / Agencies</option>
              </select>
            </div>
          )}
          {!isLogin && (
            <div className="form-group">
              <label className="form-label" htmlFor="role-name">{roleKey === 'patient' ? 'Full name' : 'Institution name'}</label>
              <input id="role-name" className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label" htmlFor="role-email">Gmail address</label>
            <input id="role-email" className="form-control" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="role-password">Password</label>
            <input id="role-password" className="form-control" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <div className="form-error" role="alert">{error}</div>}
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
            <ShieldCheck size={16} />
            {isLogin ? 'Sign in securely' : 'Create account'}
          </button>
        </form>

        {isLogin && (
          <div className="auth-accounts">
            <div className="auth-accounts-title">Available access — click to autofill</div>
            <div className="auth-accounts-grid">
              {accounts.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="auth-accounts-account"
                  onClick={() => { setEmail(account.email); setPassword(account.password); }}
                >
                  <div className="auth-accounts-role">{account.roleLabel}</div>
                  <div className="auth-accounts-email">{account.email}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="auth-switch">
          <Link to={isLogin ? meta.home.replace('/login', '/register') : meta.home}>
            <button type="button" className="link-button">
              {isLogin ? 'Register for this portal' : 'Back to sign in'}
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
