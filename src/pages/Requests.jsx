import React, { useState } from 'react';
import { ClipboardList, Plus } from 'lucide-react';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import { mockActions, useMockState } from '../data/mockService';
import { BLOOD_COMPONENTS, BLOOD_GROUPS } from '../data/mockData';
import { formatDateTime } from '../utils/formatters';

export function RequestsContent() {
  const { bloodRequests, reservations, notifications, hospitals, patients } = useMockState();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({
    patientId: 'pat-1',
    hospitalId: 'hosp-1',
    bloodGroup: 'O+',
    component: BLOOD_COMPONENTS[1],
    unitsNeeded: 1,
    requiredDate: '',
    urgency: 'medium',
  });

  const stats = [
    { label: 'Total Requests', value: bloodRequests.length, tone: 'primary' },
    { label: 'Pending Approval', value: bloodRequests.filter((r) => r.status === 'pending').length, tone: 'warning' },
    { label: 'Reserved', value: bloodRequests.filter((r) => r.status === 'reserved').length, tone: 'info' },
    { label: 'Fulfilled', value: bloodRequests.filter((r) => r.status === 'fulfilled').length, tone: 'success' },
  ];

  const handleCreateRequest = (e) => {
    e.preventDefault();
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

      {notifications.length > 0 && (
        <div className="alert alert-info">
          <ClipboardList size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{notifications.length}</strong> latest network notification{notifications.length > 1 ? 's' : ''} —{' '}
            {notifications[0].message}
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <div className="card-title">Blood Requests &amp; Reservations</div>
            <div className="card-subtitle">Medically coordinated hospital blood requests</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setIsModalOpen(true)}>
            <Plus size={14} />
            New Blood Request
          </button>
        </div>

        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Hospital</th>
                  <th>Blood Group</th>
                  <th>Units</th>
                  <th>Status</th>
                  <th>Urgency</th>
                  <th>Requested</th>
                </tr>
              </thead>
              <tbody>
                {bloodRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>
                        {patients.find((p) => p.id === request.patientId)?.name || request.patientId}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{request.component}</div>
                    </td>
                    <td>{hospitals.find((h) => h.id === request.hospitalId)?.name || request.hospitalId}</td>
                    <td><span className="badge badge-blood">{request.bloodGroup}</span></td>
                    <td>{request.unitsNeeded} / {request.unitsReserved} reserved</td>
                    <td>
                      <StatusBadge status={request.status} />
                      <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                        {request.status === 'pending' && (
                          <>
                            <button type="button" className="btn btn-soft-success btn-sm" onClick={() => handleReview(request.id, 'approved')}>Approve</button>
                            <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => handleReview(request.id, 'rejected')}>Reject</button>
                          </>
                        )}
                      </div>
                    </td>
                    <td><StatusBadge status={request.urgency} /></td>
                    <td>{formatDateTime(request.createdAt)}</td>
                  </tr>
                ))}
                {bloodRequests.length === 0 && (
                  <tr>
                    <td colSpan={7}>
                      <div className="empty-state">No blood requests found.</div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {reservations.length > 0 && (
            <>
              <div className="card-title" style={{ fontSize: '0.95rem' }}>Reservations</div>
              <div className="table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Reservation</th>
                      <th>Request</th>
                      <th>Units</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservations.map((reservation) => (
                      <tr key={reservation.id}>
                        <td>{reservation.id}</td>
                        <td>{reservation.requestId}</td>
                        <td>{reservation.units}</td>
                        <td><StatusBadge status={reservation.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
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
