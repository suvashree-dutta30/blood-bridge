import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, LogIn, Mail } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth, HOME_BY_ROLE } from '../context/AuthContext';
import { DEMO_ROLES, demoRoleById, isPendingApprovalMessage } from '../context/authSession';
import { requestLoginCode, verifyLoginCode } from '../services/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const [mode, setMode] = useState('email'); // 'email' = real passwordless, 'demo' = isolated mock workspace
  const [step, setStep] = useState('email'); // 'email' | 'code'
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [selectedRole, setSelectedRole] = useState(DEMO_ROLES[0].id);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login, startPreviewSession } = useAuth();

  const selected = demoRoleById(selectedRole) || DEMO_ROLES[0];

  const switchMode = (next) => {
    setMode(next);
    setStep('email');
    setCode('');
    setError('');
    setInfo('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const emailValue = email.trim();
    if (!EMAIL_PATTERN.test(emailValue)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError('');

    // Isolated demo workspace: no backend call, no token, mock dashboards only.
    if (mode === 'demo') {
      const demoUser = startPreviewSession(selectedRole, emailValue);
      if (!demoUser) {
        setError('Demo access is not available in this deployment.');
        return;
      }
      navigate(selected.dashboard, { replace: true });
      return;
    }

    setLoading(true);
    try {
      if (step === 'email') {
        const response = await requestLoginCode(emailValue, selected.backendRole);
        setInfo(response?.message || 'If an account exists, a verification code has been sent.');
        setStep('code');
        return;
      }
      const data = await verifyLoginCode(emailValue, selected.backendRole, code.trim());
      const session = login(data);
      navigate(HOME_BY_ROLE[session.roleKey] || selected.dashboard, { replace: true });
    } catch (err) {
      const status = err?.status;
      if (step === 'email') {
        setError(status === 400
          ? (err.message || 'Could not send a verification code.')
          : 'Unable to connect to the server. Please try again later.');
      } else if (status === 401) {
        setError(isPendingApprovalMessage(err.message)
          ? err.message
          : 'The verification code is invalid or has expired. Request a new one.');
      } else {
        setError(err.message || 'Verification failed. Please try again.');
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
        <p className="auth-subtitle">
          Sign in with a one-time code sent to your email. No password to remember.
        </p>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button type="button" className={`btn btn-sm ${mode === 'email' ? 'btn-primary' : 'btn-outline'}`} onClick={() => switchMode('email')}>
            <Mail size={14} /> Email sign-in
          </button>
          <button type="button" className={`btn btn-sm ${mode === 'demo' ? 'btn-primary' : 'btn-outline'}`} onClick={() => switchMode('demo')}>
            Demo workspace
          </button>
        </div>

        {mode === 'demo' && (
          <div className="alert alert-info" role="status" style={{ marginBottom: 16 }}>
            <strong>DEMO MODE.</strong> Opens the selected dashboard with isolated mock data.
            No real account is authenticated and no database record can be changed.
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-role">Role</label>
            <select id="login-role" className="form-control" value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)}>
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
              disabled={step === 'code'}
            />
          </div>

          {mode === 'email' && step === 'code' && (
            <div className="form-group">
              <label className="form-label" htmlFor="login-code">Verification code</label>
              <input
                id="login-code"
                className="form-control"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoComplete="one-time-code"
                required
              />
              <p className="form-hint" style={{ marginTop: 6 }}>
                Sent to {email.trim()} for the {selected.label} role.
              </p>
            </div>
          )}

          {info && step === 'code' && !error && <div className="alert alert-info" role="status">{info}</div>}
          {error && <div className="form-error" role="alert">{error}</div>}

          {mode === 'email' && (
            <p style={{ margin: 0, textAlign: 'right' }}>
              <Link to="/password-help" className="link-button">Need help signing in?</Link>
            </p>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            {mode === 'demo' ? <LogIn size={16} /> : <KeyRound size={16} />}
            {mode === 'demo'
              ? `Open ${selected.label} demo dashboard`
              : (loading ? 'Please wait…' : (step === 'email' ? 'Continue' : 'Verify code and sign in'))}
          </button>

          {mode === 'email' && step === 'code' && (
            <button type="button" className="link-button" onClick={() => { setStep('email'); setCode(''); setError(''); setInfo(''); }}>
              Use a different email
            </button>
          )}
        </form>

        <p className="auth-switch" style={{ marginTop: 16 }}>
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
