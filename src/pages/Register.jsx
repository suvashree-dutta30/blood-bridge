import React from 'react';
import { Link } from 'react-router-dom';
import { Building2, FlaskConical } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';

export default function Register() {
  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand"><BrandLogo /></div>
        <h1 className="auth-title sheen-heading">Register your institution</h1>
        <p className="auth-subtitle">
          Submit a hospital or blood-bank application. Institutional registration remains PENDING until an administrator approves it.
        </p>

        <div className="auth-accounts-grid">
          <Link to="/hospital/register" className="auth-accounts-account">
            <Building2 size={22} aria-hidden="true" />
            <div className="auth-accounts-role">Hospital registration</div>
            <div>Official institutional details</div>
          </Link>
          <Link to="/bloodbank/register" className="auth-accounts-account">
            <FlaskConical size={22} aria-hidden="true" />
            <div className="auth-accounts-role">Blood-bank registration</div>
            <div>Government or private institution</div>
          </Link>
        </div>

        <p className="auth-switch">
          Public patient browsing needs no account. Patient registration is available from the patient portal.
        </p>
        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
