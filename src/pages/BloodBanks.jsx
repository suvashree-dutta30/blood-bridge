import React from 'react';
import { Database, FlaskConical, MapPin } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { mockActions, useMockState } from '../data/mockService';

export function BloodBanksContent() {
  const { inventory, bloodBanks, bloodRequests } = useMockState();
  const unitsAvailable = inventory.filter((item) => item.status === 'available').reduce((sum, item) => sum + item.units, 0);
  const pendingRequests = bloodRequests.filter((request) => request.status === 'pending');

  const handleAccept = (request) => {
    const inventoryItem = inventory.find(
      (item) => item.bloodGroup === request.bloodGroup && item.status === 'available'
    );
    if (inventoryItem) {
      mockActions.reserveBlood({ requestId: request.id, inventoryId: inventoryItem.id, units: Math.min(request.unitsNeeded, inventoryItem.units) });
    }
  };

  const handleReject = (requestId) => {
    mockActions.updateBloodRequestStatus(requestId, 'rejected');
    mockActions.pushNotification(`Blood bank declined request ${requestId}.`, 'bloodbank');
  };

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Blood Banks" value={bloodBanks.length} helper="Connected supply partners" icon={FlaskConical} tone="primary" />
        <StatCard label="Units Available" value={unitsAvailable} helper="Across linked banks" icon={Database} tone="info" />
        <StatCard label="Network Regions" value={3} helper="Western, Central & Eastern zones" icon={MapPin} tone="secondary" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Incoming Blood Requests</div>
            <div className="card-subtitle">Requests awaiting blood bank acceptance</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Blood Group</th>
                  <th>Units</th>
                  <th>Urgency</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{request.id}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{request.component}</div>
                    </td>
                    <td><span className="badge badge-blood">{request.bloodGroup}</span></td>
                    <td>{request.unitsNeeded}</td>
                    <td><StatusBadge status={request.urgency} /></td>
                    <td><StatusBadge status={request.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-soft-success btn-sm" onClick={() => handleAccept(request)}>Accept</button>
                        <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => handleReject(request.id)}>Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {pendingRequests.length === 0 && (
                  <tr>
                    <td colSpan={6}>
                      <div className="empty-state">No incoming requests awaiting acceptance.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Blood Banks</div>
            <div className="card-subtitle">Blood banks connected to the centralized network</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bank</th>
                  <th>Code</th>
                  <th>City</th>
                  <th>Contact</th>
                  <th>Email</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bloodBanks.map((bank) => (
                  <tr key={bank.id}>
                    <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{bank.name}</td>
                    <td><span className="badge badge-blood">{bank.code}</span></td>
                    <td>{bank.city}</td>
                    <td>{bank.contact}</td>
                    <td>{bank.email}</td>
                    <td><StatusBadge status="active" /></td>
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
