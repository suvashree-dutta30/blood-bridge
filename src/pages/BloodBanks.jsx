import React, { useEffect, useState } from 'react';
import { Database, FlaskConical, MapPin } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { mockActions, useMockState } from '../data/mockService';
import { useAuth } from '../context/AuthContext';
import { fetchBloodBanks, fetchSharedInventory } from '../services/api';

export function BloodBanksContent() {
  const { isPreview } = useAuth();
  const mock = useMockState();
  const [realBanks, setRealBanks] = useState([]);
  const [realInventoryUnits, setRealInventoryUnits] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    Promise.all([fetchBloodBanks(0, 200), fetchSharedInventory({ size: 200 })])
      .then(([bData, invData]) => {
        setRealBanks(bData?.content || []);
        const items = invData?.content || [];
        setRealInventoryUnits(items.reduce((s, i) => s + (Number(i.availableUnits) || 0), 0));
      })
      .catch(() => setError('Could not load blood banks from server.'))
      .finally(() => setLoading(false));
  }, [isPreview]);

  const bloodBanks = isPreview ? mock.bloodBanks : realBanks;
  const unitsAvailable = isPreview
    ? mock.inventory.filter((item) => item.status === 'available').reduce((sum, item) => sum + (item.units || 0), 0)
    : (realInventoryUnits ?? 0);
  const pendingRequests = isPreview ? mock.bloodRequests.filter((request) => request.status === 'pending') : [];

  const handleAccept = (request) => {
    const inventoryItem = mock.inventory.find((item) => item.bloodGroup === request.bloodGroup && item.status === 'available');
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

      {isPreview && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Incoming Blood Requests (preview)</div>
              <div className="card-subtitle">Mock data only</div>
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
                    <tr><td colSpan={6}><div className="empty-state">No incoming requests awaiting acceptance.</div></td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {!isPreview && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">Incoming Blood Requests</div>
              <div className="card-subtitle">Review requests in the Requests tab (admin view)</div>
            </div>
          </div>
          <div className="card-body">
            <p className="form-hint">For live request workflow, use the <strong>Requests &amp; Reservations</strong> tab. Blood bank action queues are managed in Blood Bank portals.</p>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Blood Banks</div>
            <div className="card-subtitle">Blood banks connected to the centralized network</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="form-error" role="alert">{error}</div>}
          {loading && <p>Loading blood banks…</p>}
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bank</th>
                  <th>Code/Type</th>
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
                    <td><span className="badge badge-blood">{bank.code || bank.ownershipType || '—'}</span></td>
                    <td>{bank.city || '—'}</td>
                    <td>{bank.contact || bank.contactPhone || '—'}</td>
                    <td>{bank.email || bank.contactEmail || '—'}</td>
                    <td><StatusBadge status={(bank.verificationStatus || 'active').toString().toLowerCase()} /></td>
                  </tr>
                ))}
                {!loading && bloodBanks.length === 0 && (
                  <tr><td colSpan={6}><div className="empty-state">No blood banks found.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
