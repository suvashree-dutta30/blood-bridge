import React, { useEffect, useState } from 'react';
import { Database, Plus, RotateCcw } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { mockActions, useMockState } from '../data/mockService';
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from '../data/mockData';
import { useAuth } from '../context/AuthContext';
import { fetchSharedInventory } from '../services/api';

const STATUS_OPTIONS = ['all', 'available', 'reserved', 'critical', 'expiring soon', 'pending'];

export function InventoryContent() {
  const { isPreview } = useAuth();
  const mockState = useMockState();
  const [bloodGroup, setBloodGroup] = useState('all');
  const [status, setStatus] = useState('all');
  const [modalItem, setModalItem] = useState(null);
  const [realItems, setRealItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isModalOpen = modalItem !== null;

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    fetchSharedInventory({ page: 0, size: 200, bloodGroup: bloodGroup !== 'all' ? bloodGroup : undefined })
      .then((data) => setRealItems(data?.content || []))
      .catch(() => setError('Could not load inventory from server.'))
      .finally(() => setLoading(false));
  }, [isPreview, bloodGroup]);

  const rows = isPreview
    ? mockState.inventory.filter((item) => {
        const groupMatch = bloodGroup === 'all' || item.bloodGroup === bloodGroup;
        const statusMatch = status === 'all' || item.status === status;
        return groupMatch && statusMatch;
      }).map(i => ({ ...i, units: i.units ?? i.availableUnits ?? 0, source: i.source || i.bankId || '—' }))
    : realItems
        .filter((item) => status === 'all' || (item.status || '').toString().toLowerCase() === status)
        .map(i => ({
          id: i.id,
          bloodGroup: i.bloodGroup,
          component: i.component,
          units: i.availableUnits ?? 0,
          source: i.bloodBankName || '—',
          status: (i.status || '').toString().toLowerCase(),
          expiryDate: i.expiryDate,
        }));

  const totalUnits = rows.reduce((sum, item) => sum + (Number(item.units) || 0), 0);
  const criticalUnits = rows.filter((item) => item.status === 'critical' || item.status === 'expired').reduce((sum, item) => sum + (Number(item.units) || 0), 0);

  const openAdd = () => {
    if (!isPreview) return;
    setModalItem({ bloodGroup: 'O+', component: BLOOD_COMPONENTS[1], units: 10, source: 'bank-1', status: 'available' });
  };

  const openEdit = (item) => {
    if (!isPreview) return;
    setModalItem({ ...item });
  };

  const handleSave = () => {
    if (!isPreview || !modalItem) return;
    if (modalItem.id) {
      mockActions.updateInventoryItem(modalItem.id, { units: Number(modalItem.units) || 0, status: modalItem.status });
    } else {
      mockActions.addInventoryItem({ bloodGroup: modalItem.bloodGroup, component: modalItem.component, units: Number(modalItem.units) || 0, source: modalItem.source, status: modalItem.status });
    }
    setModalItem(null);
  };

  return (
    <>
      <div className="stats-grid">
        <StatCard label="Tracked Components" value={BLOOD_GROUPS.length * BLOOD_COMPONENTS.length} helper="Group × component combinations" icon={Database} tone="primary" />
        <StatCard label="Units Available" value={totalUnits} helper="In current filtered view" icon={Database} tone="success" />
        <StatCard label="Critical Stock" value={criticalUnits} helper="Units needing immediate action" icon={Database} tone="danger" />
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Central Blood Inventory</div>
            <div className="card-subtitle">{isPreview ? 'Preview mock ledger' : 'Shared inventory from backend (read-oriented view)'}</div>
          </div>
          {isPreview && (
            <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}>
              <Plus size={14} /> Add Stock (demo)
            </button>
          )}
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="form-error" role="alert">{error}</div>}
          {loading && <p>Loading inventory…</p>}
          <div className="filter-bar">
            <div className="filter-field" style={{ flex: '1 1 180px' }}>
              <label className="form-label" htmlFor="inventory-group">Blood group</label>
              <select id="inventory-group" className="form-control" value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}>
                <option value="all">All groups</option>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>
            <div className="filter-field" style={{ flex: '1 1 180px' }}>
              <label className="form-label" htmlFor="inventory-status">Status</label>
              <select id="inventory-status" className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option === 'all' ? 'All statuses' : option}</option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              style={{ alignSelf: 'flex-end' }}
              onClick={() => { setBloodGroup('all'); setStatus('all'); }}
            >
              <RotateCcw size={13} /> Clear Filters
            </button>
          </div>

          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Blood Group</th>
                  <th>Component</th>
                  <th>Units</th>
                  <th>Source</th>
                  <th>Status</th>
                  {isPreview && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id}>
                    <td><span className="badge badge-blood">{item.bloodGroup}</span></td>
                    <td>{item.component}</td>
                    <td style={{ fontWeight: 700 }}>{item.units}</td>
                    <td>{item.source}</td>
                    <td><StatusBadge status={item.status} /></td>
                    {isPreview && (
                      <td>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Update</button>
                      </td>
                    )}
                  </tr>
                ))}
                {!loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={isPreview ? 6 : 5}>
                      <div className="empty-state">No inventory matches the current filters.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setModalItem(null)}
        title={modalItem?.id ? 'Update Blood Stock' : 'Add Blood Stock'}
        subtitle={modalItem?.id ? 'Update network blood stock details' : 'Record newly available blood units'}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setModalItem(null)}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={handleSave}>Save</button>
          </>
        }
      >
        {modalItem && (
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Blood group</label>
              <select className="form-control" value={modalItem.bloodGroup} onChange={(e) => setModalItem({ ...modalItem, bloodGroup: e.target.value })}>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Component</label>
              <select className="form-control" value={modalItem.component} onChange={(e) => setModalItem({ ...modalItem, component: e.target.value })}>
                {BLOOD_COMPONENTS.map((component) => (
                  <option key={component} value={component}>{component}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Units</label>
              <input className="form-control" type="number" min={0} value={modalItem.units} onChange={(e) => setModalItem({ ...modalItem, units: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Source bank</label>
              <input className="form-control" value={modalItem.source} onChange={(e) => setModalItem({ ...modalItem, source: e.target.value })} />
            </div>
            <div className="form-group form-group-full">
              <label className="form-label">Status</label>
              <select className="form-control" value={modalItem.status} onChange={(e) => setModalItem({ ...modalItem, status: e.target.value })}>
                <option value="available">available</option>
                <option value="reserved">reserved</option>
                <option value="critical">critical</option>
                <option value="expiring soon">expiring soon</option>
                <option value="pending">pending</option>
              </select>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
