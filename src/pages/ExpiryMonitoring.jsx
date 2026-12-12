import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { useMockState } from '../data/mockService';
import { daysUntilExpiry, formatDate } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { fetchSharedInventory } from '../services/api';

export function ExpiryMonitoringContent() {
  const { isPreview } = useAuth();
  const mockState = useMockState();
  const [realItems, setRealItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    fetchSharedInventory({ page: 0, size: 200 })
      .then((data) => setRealItems(data?.content || []))
      .catch(() => setError('Could not load inventory for expiry monitoring.'))
      .finally(() => setLoading(false));
  }, [isPreview]);

  const expiringStock = isPreview
    ? mockState.inventory.filter((item) => item.status === 'expiring soon' || item.status === 'critical').map(i => ({ ...i, units: i.units ?? i.availableUnits ?? 0 }))
    : realItems
        .map(i => ({
          id: i.id,
          bloodGroup: i.bloodGroup,
          component: i.component,
          units: i.availableUnits ?? 0,
          expiryDate: i.expiryDate,
          status: (i.status || '').toString().toLowerCase(),
        }))
        .filter((item) => {
          if (item.status === 'expired' || item.status === 'critical') return true;
          const d = daysUntilExpiry(item.expiryDate);
          return typeof d === 'number' && d <= 30;
        });

  const criticalCount = expiringStock.filter((item) => item.status === 'critical' || item.status === 'expired').length;

  return (
    <>
      {error && <div className="form-error" role="alert">{error}</div>}
      {loading && <p>Loading expiry data…</p>}
      {criticalCount > 0 && (
        <div className="alert alert-danger">
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div><strong>{criticalCount} critical/expired item(s)</strong> require immediate attention.</div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Expiring Stock</div>
            <div className="card-subtitle">{isPreview ? 'Preview mock data' : 'From shared inventory (expiring within 30 days or flagged)'}</div>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Blood Group</th>
                  <th>Component</th>
                  <th>Units</th>
                  <th>Expires</th>
                  <th>Days Left</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {expiringStock.map((item) => (
                  <tr key={item.id}>
                    <td><span className="badge badge-blood">{item.bloodGroup}</span></td>
                    <td>{item.component}</td>
                    <td style={{ fontWeight: 700 }}>{item.units}</td>
                    <td>{formatDate(item.expiryDate)}</td>
                    <td>{daysUntilExpiry(item.expiryDate)}</td>
                    <td><StatusBadge status={item.status} /></td>
                  </tr>
                ))}
                {!loading && expiringStock.length === 0 && (
                  <tr><td colSpan={6}><div className="empty-state">No expiring/critical stock found.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
