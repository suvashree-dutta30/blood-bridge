import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { API_BASE_URL } from '../services/api';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({ id, label, value, onChange, type = 'text', required = true, placeholder, autoComplete }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <input
        id={id}
        className="form-control"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
      />
    </div>
  );
}

function emptyForm(roleKey) {
  return {
    institutionName: '',
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    district: '',
    state: '',
    registrationNumber: '',
    beds: '',
    ownershipType: 'PRIVATE',
    password: '',
    confirmPassword: '',
  };
}

async function responseMessage(response, fallback) {
  try {
    const body = await response.json();
    return body.message || body.error || fallback;
  } catch {
    return fallback;
  }
}

export default function InstitutionalRegistration({ roleKey, meta }) {
  const isHospital = roleKey === 'hospital';
  const isBloodBank = roleKey === 'bloodbank';
  const isPatient = roleKey === 'patient';
  const [form, setForm] = useState(() => emptyForm(roleKey));
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = (key) => (value) => setForm((current) => ({ ...current, [key]: value }));
  const value = (key) => form[key] || '';

  const validate = () => {
    if (!value('fullName').trim()) return 'Contact person name is required.';
    if (!value('email').trim()) return 'Official institutional email is required.';
    if (!EMAIL_PATTERN.test(value('email').trim())) return 'Please enter a valid email address.';
    if (!value('phone').trim()) return 'Contact number is required.';
    if (!value('password')) return 'Password is required.';
    if (value('password') !== value('confirmPassword')) return 'Password and password confirmation do not match.';

    if (!isPatient) {
      if (!value('institutionName').trim()) return 'Institution name is required.';
      if (!value('address').trim()) return 'Address is required.';
      if (!value('city').trim()) return 'City is required.';
      if (!value('district').trim()) return 'District is required.';
      if (!value('state').trim()) return 'State is required.';
      if (isHospital && !value('registrationNumber').trim()) return 'Hospital registration number is required.';
    }
    return '';
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    let registration;
    if (isPatient) {
      registration = {
        role: 'PATIENT',
        email: value('email').trim(),
        password: value('password'),
        confirmPassword: value('confirmPassword'),
        fullName: value('fullName').trim(),
        phone: value('phone').trim(),
      };
    } else if (isHospital) {
      registration = {
        role: 'HOSPITAL',
        email: value('email').trim(),
        password: value('password'),
        confirmPassword: value('confirmPassword'),
        fullName: value('fullName').trim(),
        phone: value('phone').trim(),
        institutionName: value('institutionName').trim(),
        registrationNumber: value('registrationNumber').trim(),
        address: value('address').trim(),
        city: value('city').trim(),
        district: value('district').trim(),
        state: value('state').trim(),
        contactPhone: value('phone').trim(),
        contactEmail: value('email').trim(),
        beds: value('beds').trim() ? Number(value('beds')) : null,
      };
    } else {
      registration = {
        role: value('ownershipType') === 'GOVERNMENT' ? 'GOVERNMENT_BLOOD_BANK' : 'PRIVATE_BLOOD_BANK',
        ownershipType: value('ownershipType') === 'GOVERNMENT' ? 'GOVERNMENT' : 'PRIVATE',
        email: value('email').trim(),
        password: value('password'),
        confirmPassword: value('confirmPassword'),
        fullName: value('fullName').trim(),
        phone: value('phone').trim(),
        institutionName: value('institutionName').trim(),
        address: value('address').trim(),
        city: value('city').trim(),
        district: value('district').trim(),
        state: value('state').trim(),
        contactPhone: value('phone').trim(),
        contactEmail: value('email').trim(),
      };
    }

    if (!API_BASE_URL) {
      setError('Backend API is not configured for this deployment.');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registration),
      });
      if (!response.ok) {
        setError(await responseMessage(response, 'Registration failed. Please check your details and try again.'));
        return;
      }
      setSubmitted(true);
      setForm((current) => ({ ...current, password: '', confirmPassword: '' }));
    } catch {
      setError('Unable to connect to the server. Please try again later.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    const pendingApproval = !isPatient;
    return (
      <div className="auth-screen">
        <div className="auth-card" role="status">
          <div className="auth-card-brand"><BrandLogo /></div>
          <CheckCircle2 size={38} aria-hidden="true" />
          <h1 className="auth-title sheen-heading">Registration successful</h1>
          <p className="auth-subtitle">
            {pendingApproval
              ? 'Your application has been submitted with PENDING approval status. An administrator must approve your institution before protected features are available.'
              : 'Your account has been created. You can now sign in.'}
          </p>
          <Link to={meta.home} className="btn btn-primary btn-lg">Return to sign in</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-card-brand"><BrandLogo /></div>
        <h1 className="auth-title sheen-heading">
          {isPatient ? 'Patient registration' : `Register your ${isHospital ? 'hospital' : 'blood bank'}`}
        </h1>
        <p className="auth-subtitle">
          {isPatient
            ? 'Create an account for your own requests. Public directory and map browsing do not require an account.'
            : 'Submit institutional details for administrator review. Approval is not automatic.'}
        </p>

        <form className="auth-form" onSubmit={submit}>
          {!isPatient && (
            <Field id="institution-name" label="Institution name" value={value('institutionName')} onChange={update('institutionName')} />
          )}
          <Field id="contact-person" label={isPatient ? 'Full name' : 'Contact person'} value={value('fullName')} onChange={update('fullName')} autoComplete="name" />
          <Field id="register-email" label={isPatient ? 'Email address' : 'Official institutional email'} type="email" value={value('email')} onChange={update('email')} placeholder="name@hospital.org" autoComplete="email" />
          <Field id="register-phone" label="Contact number" value={value('phone')} onChange={update('phone')} autoComplete="tel" />

          {!isPatient && (
            <>
              <Field id="register-address" label="Address" value={value('address')} onChange={update('address')} autoComplete="street-address" />
              <div className="form-grid">
                <Field id="register-city" label="City" value={value('city')} onChange={update('city')} autoComplete="address-level2" />
                <Field id="register-district" label="District" value={value('district')} onChange={update('district')} autoComplete="address-level1" />
              </div>
              <Field id="register-state" label="State" value={value('state')} onChange={update('state')} autoComplete="address-level1" />
            </>
          )}

          {isHospital && (
            <>
              <Field id="registration-number" label="Hospital registration number" value={value('registrationNumber')} onChange={update('registrationNumber')} />
              <Field id="register-beds" label="Beds (optional)" type="number" value={value('beds')} onChange={update('beds')} required={false} />
            </>
          )}

          {isBloodBank && (
            <div className="form-group">
              <label className="form-label" htmlFor="ownership-type">Blood-bank type</label>
              <select id="ownership-type" className="form-control" value={value('ownershipType')} onChange={(e) => update('ownershipType')(e.target.value)}>
                <option value="GOVERNMENT">Government</option>
                <option value="PRIVATE">Private</option>
              </select>
            </div>
          )}

          <Field id="register-password" label="Password" type="password" value={value('password')} onChange={update('password')} autoComplete="new-password" />
          <Field id="confirm-password" label="Confirm password" type="password" value={value('confirmPassword')} onChange={update('confirmPassword')} autoComplete="new-password" />

          {error && <div className="form-error" role="alert">{error}</div>}
          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <ShieldCheck size={16} />
            {loading ? 'Submitting...' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          <Link to={meta.home}>
            <button type="button" className="link-button"><ArrowLeft size={13} /> Back to sign in</button>
          </Link>
        </p>
      </div>
    </div>
  );
}
