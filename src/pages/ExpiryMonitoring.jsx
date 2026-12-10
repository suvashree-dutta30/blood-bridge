import React from 'react';
import { Clock } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { useMockState } from '../data/mockService';
import { daysUntilExpiry, formatDate } from '../utils/formatters';

export function ExpiryMonitoringContent() {
  const { inventory } = useMockState();
  const expiringStock = inventory.filter((item) => item.status === 'expiring soon' || item.status === 'critical');
  const criticalCount = expiringStock.filter((item) => item.status === 'critical').length;

  return (
    <>
      {criticalCount > 0 && (
        <div className="alert alert-danger">
          <Clock size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{criticalCount} critical stock item{criticalCount > 1 ? 's' : ''}</strong> require immediate
            allocation review before expiry.
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Expiring Stock</div>
            <div className="card-subtitle">Units approaching expiry within the monitoring window</div>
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
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
