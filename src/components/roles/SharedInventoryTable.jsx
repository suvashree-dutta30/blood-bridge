import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { BLOOD_GROUPS, BLOOD_COMPONENTS } from '../../data/mockData';
import { getSharedInventory, useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

export default function SharedInventoryTable({ compact = false }) {
  const state = useMockState();
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const [component, setComponent] = useState('all');

  const rows = useMemo(() => {
    const haystack = query.trim().toLowerCase();
    return getSharedInventory(state).filter((item) => {
      const matchesGroup = group === 'all' || item.bloodGroup === group;
      const matchesComponent = component === 'all' || item.component === component;
      const matchesQuery =
        !haystack ||
        `${item.bankName} ${item.bankType} ${item.bankCity} ${item.batchId}`.toLowerCase().includes(haystack);
      return matchesGroup && matchesComponent && matchesQuery;
    });
  }, [state, query, group, component]);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Shared blood availability</div>
          <div className="card-subtitle">Read-only consolidated view across government and private blood banks</div>
        </div>
      </div>
      <div className="card-body role-stack">
        <div className="filter-bar">
          <div className="filter-field search-field">
            <label className="form-label">Search</label>
            <Search size={15} aria-hidden="true" />
            <input className="form-control" placeholder="Bank, city, batch" value={query} onChange={(e) => setQuery(e.target.value)} />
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
                  <td><span className={`badge ${item.bankType === 'government' ? 'badge-info' : 'badge-neutral'}`}>{item.bankType}</span></td>
                  <td>{item.bankCity}</td>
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
      </div>
    </div>
  );
}
