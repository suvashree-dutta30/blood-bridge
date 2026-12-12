import React, { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import mockActions, { getRequestQueue, useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';
import { acceptBloodBankRequest, approveBloodRequest, rejectBloodRequest, fulfillBloodRequest } from '../../services/api';

export default function RequestQueue({ bankId, reviewer, allowed = true, realMode = false, realRequests = [], onRefresh }) {
  const { bloodRequests } = useMockState();
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const queue = realMode
    ? (realRequests || []).map((r, i) => ({
        ...r,
        queuePosition: i + 1,
        name: r.patientName || r.requesterName || 'Requester',
        location: r.location || '—',
        priority: r.priority,
        createdAt: r.requestDate || r.createdAt,
        type: r.requesterType || '—',
        unitsNeeded: r.requiredUnits,
        component: r.component,
        bloodGroup: r.bloodGroup,
        status: (r.status || '').toString().toLowerCase(),
        assignedBloodBankId: r.assignedBloodBankId,
        assignedBloodBankName: r.assignedBloodBankName,
      }))
    : getRequestQueue(bloodRequests);

  const handleApprove = async (request) => {
    if (realMode) {
      setBusy(true);
      setMessage('');
      try {
        await approveBloodRequest(request.id);
        setMessage(`Request ${request.id} approved (stock reserved where available).`);
        onRefresh?.();
      } catch (e) {
        const msg = e?.message || 'Approval failed.';
        setMessage(`Approval failed: ${msg}`);
      } finally {
        setBusy(false);
      }
      return;
    }
    const result = mockActions.approveRequest(request.id, bankId, reviewer);
    setMessage(
      result.ok
        ? `Request ${request.id} approved and stock reserved.`
        : `${result.error}${result.suggestions?.length ? ` Suggested: ${result.suggestions[0].bank.name}.` : ''}`
    );
  };

  const handleReject = async () => {
    if (!rejecting) return;
    if (realMode) {
      setBusy(true);
      setMessage('');
      try {
        await rejectBloodRequest(rejecting.id, reason || 'Not specified');
        setMessage(`Request ${rejecting.id} rejected.`);
        setRejecting(null);
        setReason('');
        onRefresh?.();
      } catch (e) {
        setMessage('Rejection failed.');
      } finally {
        setBusy(false);
      }
      return;
    }
    mockActions.rejectRequest(rejecting.id, bankId, reason, reviewer);
    setMessage(`Request ${rejecting.id} rejected.`);
    setRejecting(null);
    setReason('');
  };

  const handleAccept = async (request) => {
    if (!realMode) return;
    setBusy(true);
    setMessage('');
    try {
      await acceptBloodBankRequest(request.id);
      setMessage(`Request ${request.id} accepted/assigned to your bank.`);
      onRefresh?.();
    } catch (e) {
      setMessage('Accept failed (may already be assigned or not allowed).');
    } finally {
      setBusy(false);
    }
  };

  const handleFulfill = async (request) => {
    if (!realMode) return;
    setBusy(true);
    setMessage('');
    try {
      await fulfillBloodRequest(request.id);
      setMessage(`Request ${request.id} fulfilled (issued from reserved stock).`);
      onRefresh?.();
    } catch (e) {
      setMessage('Fulfill failed. Ensure request is approved and stock is reserved.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Incoming Blood Requests</div>
          <div className="card-subtitle">Priority Queue · FIFO for equal priority · manual review required</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {message && <div className="alert alert-info">{message}</div>}
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Request ID</th>
                {!realMode && <th>Type</th>}
                <th>Requester/Patient</th>
                {!realMode && <th>Contact</th>}
                <th>Location</th>
                <th>Blood</th>
                <th>Units</th>
                <th>Priority</th>
                <th>Submitted</th>
                {!realMode && <th>Requisition</th>}
                <th>Status</th>
                {allowed && <th>Review</th>}
              </tr>
            </thead>
            <tbody>
              {queue.map((request) => (
                <tr key={request.id}>
                  <td><strong>{request.queuePosition || '—'}</strong></td>
                  <td>{request.id}</td>
                  {!realMode && <td>{request.type}</td>}
                  <td>{request.name || request.patientName || '—'}</td>
                  {!realMode && <td>{request.phone}<br /><span className="form-hint">{request.email}</span></td>}
                  <td>{request.location || '—'}</td>
                  <td><span className="badge badge-blood">{request.bloodGroup}</span><br /><span className="form-hint">{request.component}</span></td>
                  <td>{request.unitsNeeded}</td>
                  <td><span className="badge badge-danger">{String(request.priority || '').replace(/_/g, ' ')}</span></td>
                  <td>{formatDateTime(request.createdAt)}</td>
                  {!realMode && <td><span className="form-hint">—</span></td>}
                  <td><StatusBadge status={request.status} /></td>
                  {allowed && (
                    <td>
                      <div className="row-actions">
                        {realMode && !request.assignedBloodBankId && ['pending', 'under_review'].includes(String(request.status||'').toLowerCase()) && (
                          <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => handleAccept(request)}>Accept</button>
                        )}
                        <button type="button" className="btn btn-soft-success btn-sm" disabled={busy || !['pending','under_review'].includes(String(request.status||'').toLowerCase())} onClick={() => handleApprove(request)}>
                          <CheckCircle2 size={13} /> Approve
                        </button>
                        <button type="button" className="btn btn-soft-danger btn-sm" disabled={busy || ['approved','fulfilled','rejected','cancelled'].includes(String(request.status||'').toLowerCase())} onClick={() => setRejecting(request)}>
                          <XCircle size={13} /> Reject
                        </button>
                        {realMode && String(request.status||'').toLowerCase() === 'approved' && (
                          <button type="button" className="btn btn-soft-success btn-sm" disabled={busy} onClick={() => handleFulfill(request)}>Fulfill</button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {queue.length === 0 && <tr><td colSpan={realMode ? 10 : 13}><div className="table-empty">No requests to display.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <Modal
        isOpen={Boolean(rejecting)}
        onClose={() => setRejecting(null)}
        title="Reject request"
        subtitle={rejecting ? `Request ${rejecting.id}` : ''}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setRejecting(null)}>Cancel</button>
            <button type="button" className="btn btn-primary" onClick={handleReject}>Confirm rejection</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Rejection reason</label>
          <textarea className="form-control" rows="3" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
