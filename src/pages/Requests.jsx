import React, { useEffect, useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { mockActions, useMockState } from '../data/mockService';
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from '../data/mockData';
import { formatDateTime } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { fetchAllBloodRequests } from '../services/api';

export function RequestsContent() {
  const { isPreview } = useAuth();
  const mock = useMockState();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ patientId: 'pat-1', hospitalId: 'hosp-1', bloodGroup: 'O+', component: BLOOD_COMPONENTS[1], unitsNeeded: 1, requiredDate: '', urgency: 'medium' });
  const [realRequests, setRealRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    fetchAllBloodRequests(0, 100)
      .then((data) => setRealRequests(data?.content || []))
      .catch(() => setError('Could not load requests from server.'))
      .finally(() => setLoading(false));
  }, [isPreview]);

  const bloodRequests = isPreview ? mock.bloodRequests : realRequests;
  const reservations = isPreview ? mock.reservations : [];
  const notifications = isPreview ? mock.notifications : [];

  const stats = [
    { label: 'Total Requests', value: bloodRequests.length, tone: 'primary' },
    { label: 'Pending', value: bloodRequests.filter((r) => String(r.status || '').toLowerCase() === 'pending').length, tone: 'warning' },
    { label: 'Approved/Reserved', value: bloodRequests.filter((r) => ['approved', 'reserved', 'under_review'].includes(String(r.status || '').toLowerCase())).length, tone: 'info' },
    { label: 'Fulfilled', value: bloodRequests.filter((r) => String(r.status || '').toLowerCase() === 'fulfilled').length, tone: 'success' },
  ];

  const handleCreateRequest = (e) => {
    e.preventDefault();
    if (!isPreview) return;
    const created = mockActions.createBloodRequest({
      hospitalId: form.hospitalId,
      patientId: form.patientId,
      bloodGroup: form.bloodGroup,
      component: form.component,
      unitsNeeded: form.unitsNeeded,
      requiredDate: form.requiredDate || null,
      urgency: form.urgency,
    });
    mockActions.pushNotification(`Blood request ${created.id} submitted for ${created.bloodGroup} ${created.component}.`, 'hospital');
    setIsModalOpen(false);
    setForm({ ...form, unitsNeeded: 1, requiredDate: '', urgency: 'medium' });
  };

  const handleReview = (requestId, status) => {
    if (!isPreview) return;
    mockActions.updateBloodRequestStatus(requestId, status);
    mockActions.pushNotification(`Blood request ${requestId} ${status}.`, 'network');
  };

  return (
    <>
      <div className="stats-grid">
        {stats.map((stat) => (
          <StatCard key={stat.label} label={stat.label} value={stat.value} helper="BloodBridge network" icon={ClipboardList} tone={stat.tone} />
        ))}
      </div>

      {isPreview && notifications.length > 0 && (
        <div className="alert alert-info">
          <ClipboardList size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div><strong>{notifications.length}</strong> latest network notification(s) — {notifications[0].message}</div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Blood Requests &amp; Reservations</div>
            <div className="card-subtitle">{isPreview ? 'Medically coordinated hospital blood requests (preview)' : 'Requests from backend (read-only admin view)'}</div>
          </div>
          {isPreview && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>
              <Plus size={14} /> New Blood Request (demo)
            </button>
          )}
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {error && <div className="form-error" role="alert">{error}</div>}
          {loading && <p>Loading requests…</p>}
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>{isPreview ? 'Hospital' : 'Requester'}</th>
                  <th>Blood Group</th>
                  <th>Units</th>
                  <th>Status</th>
                  <th>Priority/Urgency</th>
                  <th>Requested</th>
                </tr>
              </thead>
              <tbody>
                {bloodRequests.map((request) => {
                  const isReal = !isPreview;
                  const patientName = isReal ? (request.patientName || '—') : (mock.patients?.find((p) => p.id === request.patientId)?.name || request.patientId);
                  const hospitalName = isReal ? (request.requesterType || '—') : (mock.hospitals?.find((h) => h.id === request.hospitalId)?.name || request.hospitalId);
                  const unitsNeeded = isReal ? (request.requiredUnits ?? 0) : (request.unitsNeeded ?? 0);
                  const unitsReserved = isReal ? (request.reservedUnits ?? 0) : (request.unitsReserved ?? 0);
                  const urgency = isReal ? (request.priority || '—') : (request.urgency || request.priority || '—');
                  const createdAt = isReal ? (request.requestDate || request.requiredAt) : request.createdAt;
                  return (
                    <tr key={request.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{patientName}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{request.component}</div>
                      </td>
                      <td>{hospitalName}</td>
                      <td><span className="badge badge-blood">{request.bloodGroup}</span></td>
                      <td>{unitsNeeded} / {unitsReserved} reserved</td>
                      <td><StatusBadge status={String(request.status || '').toLowerCase()} /></td>
                      <td><StatusBadge status={String(urgency).toLowerCase().replace(/\s+/g, ' ')} /></td>
                      <td>{formatDateTime(createdAt)}</td>
                    </tr>
                  );
                })}
                {!loading && bloodRequests.length === 0 && (
                  <tr><td colSpan={7}><div className="empty-state">No blood requests found.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="New Blood Request"
        subtitle="Submit a blood request into the network"
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setIsModalOpen(false)}>Cancel</button>
            <button type="submit" form="new-request-form" className="btn btn-primary">Submit Request</button>
          </>
        }
      >
        <form id="new-request-form" className="auth-form" onSubmit={handleCreateRequest}>
          <div className="form-group">
            <label className="form-label">Patient</label>
            <select className="form-control" value={form.patientId} onChange={(e) => setForm({ ...form, patientId: e.target.value })}>
              {patients.map((patient) => (
                <option key={patient.id} value={patient.id}>{patient.name} ({patient.bloodGroup})</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label className="form-label">Hospital</label>
            <select className="form-control" value={form.hospitalId} onChange={(e) => setForm({ ...form, hospitalId: e.target.value })}>
              {hospitals.map((hospital) => (
                <option key={hospital.id} value={hospital.id}>{hospital.name}</option>
              ))}
            </select>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Blood group</label>
              <select className="form-control" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>{group}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Component</label>
              <select className="form-control" value={form.component} onChange={(e) => setForm({ ...form, component: e.target.value })}>
                {BLOOD_COMPONENTS.map((component) => (
                  <option key={component} value={component}>{component}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Units needed</label>
              <input className="form-control" type="number" min={1} max={10} value={form.unitsNeeded} onChange={(e) => setForm({ ...form, unitsNeeded: Number(e.target.value) })} />
            </div>
            <div className="form-group">
              <label className="form-label">Required date</label>
              <input className="form-control" type="date" value={form.requiredDate} onChange={(e) => setForm({ ...form, requiredDate: e.target.value })} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Urgency</label>
            <select className="form-control" value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </form>
      </Modal>
    </>
  );
}
