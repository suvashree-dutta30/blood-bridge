import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { changePassword } from '../services/api';

export default function PasswordHelp() {
  const { user, isPreview } = useAuth();
  const canChange = Boolean(user) && !isPreview;
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (!currentPassword || !newPassword) {
      setError('Enter your current and new password.');
      return;
    }
    if (newPassword.length < 8) {
      setError('The new password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new password and confirmation do not match.');
      return;
    }
    setLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setSuccess('Password updated. Use the new password at your next sign-in.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err?.status === 401
        ? 'Your current password is incorrect.'
        : 'Password update failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand"><BrandLogo /></div>
        <h1 className="auth-title sheen-heading">Password help</h1>
        {isPreview && (
          <div className="alert alert-info" role="status">
            You are in Developer Preview. Preview sessions cannot change real account passwords.
          </div>
        )}
        {canChange ? (
          <>
            <p className="auth-subtitle">
              Signed in as <strong>{user.email}</strong>. You can change your password here.
            </p>
            <form className="auth-form" onSubmit={submit}>
              <div className="form-group">
                <label className="form-label" htmlFor="current-password">Current password</label>
                <input id="current-password" className="form-control" type="password" value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="new-password">New password (min 8 characters)</label>
                <input id="new-password" className="form-control" type="password" value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" required />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="confirm-new-password">Confirm new password</label>
                <input id="confirm-new-password" className="form-control" type="password" value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" required />
              </div>
              {error && <div className="form-error" role="alert">{error}</div>}
              {success && <div className="alert alert-info" role="status">{success}</div>}
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
                <ShieldCheck size={16} />
                {loading ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="auth-subtitle">
              If you forgot your password, recovery is handled by the BloodBridge network administrator.
              No self-service email reset is configured on this deployment, so no reset link can be sent.
            </p>
            <div className="alert alert-info" role="status">
              <KeyRound size={16} style={{ marginRight: 8, flexShrink: 0 }} />
              <span>
                Contact your administrator with your registered email address. They can verify your identity
                and reset the account through the authorized admin workflow. Never share your password.
              </span>
            </div>
            <p className="auth-subtitle">
              If you do remember your current password, sign in and use this page to change it.
            </p>
          </>
        )}
        <p className="auth-switch">
          <Link to="/login">
            <button type="button" className="link-button"><ArrowLeft size={13} /> Back to sign in</button>
          </Link>
        </p>
      </div>
    </div>
  );
}
