import React, { useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { BLOOD_GROUPS, BLOOD_COMPONENTS } from '../../data/mockData';
import { getSharedInventory, useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';
import { fetchSharedInventory } from '../../services/api';

export default function SharedInventoryTable({ compact = false }) {
  const { isPreview } = useAuth();
  const state = useMockState();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [component, setComponent] = useState('all');
  const [realRows, setRealRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isPreview) {
      setLoading(true);
      setError('');
      fetchSharedInventory({ page: 0, size: 100, bloodGroup: group !== 'all' ? group : undefined, component: component !== 'all' ? component : undefined })
        .then((data) => setRealRows(data?.content || []))
        .catch(() => setError('Could not load shared inventory from the server.'))
        .finally(() => setLoading(false));
    }
  }, [isPreview, group, component]);

  const rows = useMemo(() => {
    if (!isPreview) {
      return realRows.map((item) => ({
        id: item.id,
        bankName: item.bloodBankName || 'Blood Bank',
        bankType: (item.bankType || '').toLowerCase(),
        bankCity: item.bloodBankName ? '' : '—',
        bloodGroup: item.bloodGroup,
        component: item.component,
        availableUnits: item.availableUnits,
        reservedUnits: item.reservedUnits,
        expiryDate: item.expiryDate,
        status: (item.status || '').toString().toLowerCase(),
        updatedAt: item.lastUpdated,
        batchId: item.batchNumber || '',
      }));
    }
    const haystack = query.trim().toLowerCase();
    return getSharedInventory(state).filter((item) => {
      const matchesGroup = group === 'all' || item.bloodGroup === group;
      const matchesComponent = component === 'all' || item.component === component;
      const matchesQuery =
        !haystack ||
        `${item.bankName} ${item.bankType} ${item.bankCity} ${item.batchId}`.toLowerCase().includes(haystack);
      return matchesGroup && matchesComponent && matchesQuery;
    });
  }, [isPreview, realRows, state, query, group, component]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Shared blood availability</div>
          <div className="card-subtitle">Read-only consolidated view across government and private blood banks</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="filter-bar">
          <div className="filter-field search-field">
            <label className="form-label">Search</label>
            <Search size={15} aria-hidden="true" />
            <input className="form-control" placeholder="Bank, city, batch" value={query} onChange={(e) => setQuery(e.target.value)} disabled={!isPreview} title={!isPreview ? 'Search is available in preview mode; use filters for server data.' : ''} />
          </div>
          <div className="filter-field">
            <label className="form-label">Blood group</label>
            <select className="form-control" value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="all">All groups</option>
              {BLOOD_GROUPS.map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
          <div className="filter-field">
            <label className="form-label">Component</label>
            <select className="form-control" value={component} onChange={(e) => setComponent(e.target.value)}>
              <option value="all">All components</option>
              {BLOOD_COMPONENTS.map((value) => <option key={value}>{value}</option>)}
            </select>
          </div>
        </div>
        {loading && <p>Loading shared inventory…</p>}
        {!loading && (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Blood Bank</th>
                  <th>Type</th>
                  <th>Location</th>
                  <th>Blood Group</th>
                  <th>Component</th>
                  <th>Available</th>
                  <th>Reserved</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  {!compact && <th>Last Updated</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td>{item.bankName}</td>
                    <td><span className={`badge ${(item.bankType === 'government' || item.bankType === 'GOVERNMENT') ? 'badge-info' : 'badge-neutral'}`}>{item.bankType || '—'}</span></td>
                    <td>{item.bankCity || '—'}</td>
                    <td><span className="badge badge-blood">{item.bloodGroup}</span></td>
                    <td>{item.component}</td>
                    <td>{item.availableUnits}</td>
                    <td>{item.reservedUnits}</td>
                    <td>{formatDateTime(item.expiryDate)}</td>
                    <td><StatusBadge status={item.status} /></td>
                    {!compact && <td>{formatDateTime(item.updatedAt)}</td>}
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr><td colSpan={compact ? 9 : 10}><div className="table-empty">No stock matches these filters.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
