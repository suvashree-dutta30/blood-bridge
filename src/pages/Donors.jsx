import React from 'react';
import { Users } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { DONORS } from '../data/mockData';
import { formatDate } from '../utils/formatters';

export function DonorsContent() {
  const activeDonors = DONORS.filter((donor) => donor.status === 'active').length;

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Registered Donors" value={DONORS.length} helper="On BloodBridge registry" icon={Users} tone="primary" />
        <StatCard label="Active Donors" value={activeDonors} helper="Eligible for donation" icon={Users} tone="success" />
        <StatCard label="Deferred / Inactive" value={DONORS.length - activeDonors} helper="Currently not donating" icon={Users} tone="warning" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Donor Management</div>
            <div className="card-subtitle">Verified blood donors across the network</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                {DONORS.map((donor) => (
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
        </div>
      </div>
    </>
  );
}
