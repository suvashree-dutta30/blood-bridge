import React, { useState } from 'react';
import { Clock, Plus, RotateCcw, Send } from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from '../../data/mockData';
import mockActions, { useMockState } from '../../data/mockService';
import { daysUntilExpiry, formatDateTime } from '../../utils/formatters';

const emptyForm = {
  batchId: '',
  bloodGroup: 'O+',
  component: BLOOD_COMPONENTS[0],
  totalUnits: 10,
  collectionDate: '',
  expiryDate: '',
};

export default function InventoryManager({ bankId }) {
  const { inventory, reservations } = useMockState();
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState('');
  const own = inventory.filter((item) => (item.bankId || item.source) === bankId);

  const openAdd = () => {
    setEditing({ isNew: true });
    setForm({ ...emptyForm, collectionDate: new Date().toISOString().slice(0, 10), expiryDate: '' });
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      batchId: item.batchId,
      bloodGroup: item.bloodGroup,
      component: item.component,
      totalUnits: item.totalUnits || item.units,
      availableUnits: item.availableUnits,
      expiryDate: item.expiryDate ? item.expiryDate.slice(0, 10) : '',
      status: item.status,
    });
  };

  const save = () => {
    if (editing?.isNew) {
      mockActions.addInventoryItem({ ...form, bankId }, bankId);
      setMessage('New batch added to your inventory.');
    } else if (editing) {
      mockActions.updateInventoryItem(editing.id, form, bankId);
      setMessage('Inventory record updated.');
    }
    setEditing(null);
  };

  const release = (item) => {
    const reservation = reservations.find((r) => r.inventoryId === item.id && r.status === 'reserved');
    if (reservation) {
      mockActions.releaseReservation(reservation.id, bankId);
      setMessage('Reservation released and stock returned to availability.');
    }
  };

  const issue = (item) => {
    const reservation = reservations.find((r) => r.inventoryId === item.id && r.status === 'reserved');
    if (reservation) {
      mockActions.issueReservation(reservation.id, bankId);
      setMessage('Reserved stock issued. Inventory totals reduced.');
    }
  };

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  return (
    <div className="role-stack">
      {message && <div className="alert alert-info">{message}</div>}
      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Your inventory</div>
            <div className="card-subtitle">Only this blood bank can add, edit, release, or issue these batches</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAdd}><Plus size={14} /> Add stock</button>
        </div>
        <div className="card-body role-stack">
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Batch ID</th>
                  <th>Blood Group</th>
                  <th>Component</th>
                  <th>Total</th>
                  <th>Available</th>
                  <th>Reserved</th>
                  <th>Collection</th>
                  <th>Expiry</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {own.map((item) => (
                  <tr key={item.id}>
                    <td>{item.batchId}</td>
                    <td><span className="badge badge-blood">{item.bloodGroup}</span></td>
                    <td>{item.component}</td>
                    <td>{item.totalUnits || item.units}</td>
                    <td>{item.availableUnits}</td>
                    <td>{item.reservedUnits}</td>
                    <td>{formatDateTime(item.collectionDate)}</td>
                    <td>{formatDateTime(item.expiryDate)} <span className="form-hint">({daysUntilExpiry(item.expiryDate)} days)</span></td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(item)}>Edit</button>
                        <button type="button" className="btn btn-outline btn-sm" onClick={() => release(item)}><RotateCcw size={13} /> Release</button>
                        <button type="button" className="btn btn-soft-success btn-sm" onClick={() => issue(item)}><Send size={13} /> Issue</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {own.length === 0 && <tr><td colSpan={10}><div className="table-empty">No inventory batches belong to this blood bank.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Inventory transaction history</div>
            <div className="card-subtitle">Audit trail for creation, updates, reservations, releases, and expiry changes</div>
          </div>
        </div>
        <div className="card-body role-stack">
          {own.flatMap((item) => (item.history || []).map((entry) => ({ ...entry, batchId: item.batchId })))
            .sort((a, b) => new Date(b.at) - new Date(a.at))
            .slice(0, 30)
            .map((entry) => (
              <div key={entry.id} className="history-row">
                <Clock size={14} aria-hidden="true" />
                <div><strong>{entry.batchId} · {entry.action}</strong><div className="form-hint">{entry.detail}</div></div>
                <span className="form-hint">{formatDateTime(entry.at)}</span>
              </div>
            ))}
        </div>
      </div>

      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing?.isNew ? 'Add blood stock' : 'Update blood stock'}
        subtitle="Changes apply only to your blood bank"
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={save}>Save</button>
          </>
        }
      >
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Batch ID</label>
            <input className="form-control" value={form.batchId || ''} onChange={update('batchId')} />
          </div>
          <div className="form-group">
            <label className="form-label">Blood group</label>
            <select className="form-control" value={form.bloodGroup} onChange={update('bloodGroup')}>
              {BLOOD_GROUPS.map((group) => <option key={group}>{group}</option>)}
            </select>
          </div>
          <div className="form-group form-group-full">
            <label className="form-label">Component</label>
            <select className="form-control" value={form.component} onChange={update('component')}>
              {BLOOD_COMPONENTS.map((component) => <option key={component}>{component}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Total quantity</label>
            <input className="form-control" type="number" min="0" value={form.totalUnits} onChange={update('totalUnits')} />
          </div>
          {!editing?.isNew && (
            <div className="form-group">
              <label className="form-label">Available quantity</label>
              <input className="form-control" type="number" min="0" value={form.availableUnits ?? 0} onChange={update('availableUnits')} />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Collection date</label>
            <input className="form-control" type="date" value={form.collectionDate || ''} onChange={update('collectionDate')} />
          </div>
          <div className="form-group">
            <label className="form-label">Expiry date</label>
            <input className="form-control" type="date" value={form.expiryDate || ''} onChange={update('expiryDate')} />
          </div>
        </div>
      </Modal>
    </div>
  );
}
