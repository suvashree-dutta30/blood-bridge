import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

const ORG_TYPES = ['Hospital', 'Blood Bank', 'Central Network Admin', 'Donor'];

export default function Register() {
  const [orgType, setOrgType] = useState('Hospital');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (orgName.trim().length < 3) {
      setError('Please enter a valid organization name.');
      return;
    }
    if (!emailValid) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setError('');
    navigate('/login');
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand">
          <BrandLogo />
        </div>
        <h1 className="auth-title sheen-heading">Register your institution</h1>
        <p className="auth-subtitle">Join the Centralized Hospital and Blood Bank Management Network.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="register-org-type">Institution type</label>
            <select
              id="register-org-type"
              className="form-control"
              value={orgType}
              onChange={(e) => setOrgType(e.target.value)}
            >
              {ORG_TYPES.map((type) => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="register-org-name">Organization / facility name</label>
            <input
              id="register-org-name"
              className="form-control"
              required
              placeholder="City General Hospital"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="register-email">Work email</label>
            <input
              id="register-email"
              className="form-control"
              type="email"
              required
              placeholder="contact@hospital.org"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="register-password">Password</label>
            <input
              id="register-password"
              className="form-control"
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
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
            <UserPlus size={16} />
            Create Account
          </button>
        </form>

        <p className="auth-switch">
          Already registered?{' '}
          <Link to="/login">
            <button type="button" style={{ background: 'none', border: 'none', padding: 0, color: 'var(--color-primary)', fontWeight: 600, cursor: 'pointer' }}>
              Sign in
            </button>
          </Link>
        </p>
      </div>
    </div>
  );
}
