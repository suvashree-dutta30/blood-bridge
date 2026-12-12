import React from 'react';
import { Users } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { DONORS } from '../data/mockData';
import { formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';

export function DonorsContent() {
  const { isPreview } = useAuth();
  const donors = isPreview ? DONORS : [];
  const activeDonors = donors.filter((donor) => donor.status === 'active').length;

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Registered Donors" value={isPreview ? donors.length : '—'} helper={isPreview ? 'On BloodBridge registry (preview)' : 'Not available from backend API'} icon={Users} tone="primary" />
        <StatCard label="Active Donors" value={isPreview ? activeDonors : '—'} helper={isPreview ? 'Eligible for donation (preview)' : 'Not available from backend API'} icon={Users} tone="success" />
        <StatCard label="Deferred / Inactive" value={isPreview ? (donors.length - activeDonors) : '—'} helper={isPreview ? 'Currently not donating (preview)' : 'Not available from backend API'} icon={Users} tone="warning" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Donor Management</div>
            <div className="card-subtitle">{isPreview ? 'Verified blood donors (preview data)' : 'Donor directory'}</div>
          </div>
        </div>
        <div className="card-body">
          {!isPreview ? (
            <div className="alert alert-info" role="status">
              Donor listing is not connected to a backend API in this build. There are no donor records shown here to avoid presenting mock data as real. Use blood bank donation records via backend tools if needed.
            </div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Donor</th>
                    <th>Blood Group</th>
                    <th>Phone</th>
                    <th>Last Donated</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {donors.map((donor) => (
                    <tr key={donor.id}>
                      <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{donor.name}</td>
                      <td><span className="badge badge-blood">{donor.bloodGroup}</span></td>
                      <td>{donor.phone}</td>
                      <td>{formatDate(donor.lastDonated)}</td>
                      <td><StatusBadge status={donor.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
