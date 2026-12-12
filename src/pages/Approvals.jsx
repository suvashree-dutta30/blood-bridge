import React, { useCallback, useEffect, useState } from 'react';
import StatusBadge from '../components/common/StatusBadge';
import { API_BASE_URL, getToken } from '../services/api';

async function adminRequest(path, options = {}) {
  if (!API_BASE_URL) throw new Error('Backend API is not configured for this deployment.');
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers },
  });
  if (!response.ok) {
    const err = new Error(`Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }
  return response.status === 204 ? null : response.json();
}

export function ApprovalsContent() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setApplications(await adminRequest('/api/admin/registrations/pending'));
    } catch {
      setError('Unable to load pending registrations. Administrator sign-in is required.');
      setApplications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleReview = async (application, status) => {
    const segment = application.institutionType === 'HOSPITAL' ? 'hospitals' : 'blood-banks';
    try {
      await adminRequest(`/api/admin/registrations/${segment}/${application.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await load();
    } catch {
      setError('Review failed. Please refresh and try again.');
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Institution Approvals</div>
          <div className="card-subtitle">Hospital and blood bank onboarding requests awaiting review</div>
        </div>
      </div>
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {error && <div className="form-error" role="alert">{error}</div>}
        {loading ? (
          <p>Loading pending registrations…</p>
        ) : applications.length === 0 ? (
          <p>No pending institutional registrations.</p>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Institution</th>
                  <th>Type</th>
                  <th>Contact</th>
                  <th>Submitted</th>
                  <th>Status</th>
                  <th>Review</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((application) => (
                  <tr key={`${application.institutionType}-${application.id}`}>
                    <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{application.institutionName}</td>
                    <td><span className="badge badge-blood">{application.institutionType === 'HOSPITAL' ? 'Hospital' : 'Blood Bank'}</span></td>
                    <td>{application.contactPerson || '—'}<br />{application.contactEmail || ''}</td>
                    <td>{application.registrationDate ? new Date(application.registrationDate).toLocaleString() : '—'}</td>
                    <td><StatusBadge status={String(application.status || 'PENDING').toLowerCase()} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-soft-success btn-sm" onClick={() => handleReview(application, 'APPROVED')}>Approve</button>
                        <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => handleReview(application, 'REJECTED')}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
