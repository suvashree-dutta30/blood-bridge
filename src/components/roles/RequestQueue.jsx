import React, { useState } from 'react';
import { CheckCircle2, FileText, XCircle } from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import mockActions, { getRequestQueue, useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

export default function RequestQueue({ bankId, reviewer, allowed = true }) {
  const { bloodRequests } = useMockState();
  const [rejecting, setRejecting] = useState(null);
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const queue = getRequestQueue(bloodRequests);

  const handleApprove = (request) => {
    const result = mockActions.approveRequest(request.id, bankId, reviewer);
    setMessage(
      result.ok
        ? `Request ${request.id} approved and stock reserved.`
        : `${result.error}${result.suggestions?.length ? ` Suggested: ${result.suggestions[0].bank.name}.` : ''}`
    );
  };

  const handleReject = () => {
    if (!rejecting) return;
    mockActions.rejectRequest(rejecting.id, bankId, reason, reviewer);
    setMessage(`Request ${rejecting.id} rejected.`);
    setRejecting(null);
    setReason('');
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
                <th>Queue</th>
                <th>Request ID</th>
                <th>Type</th>
                <th>Requester</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Blood</th>
                <th>Units</th>
                <th>Priority</th>
                <th>Submitted</th>
                <th>Requisition</th>
                <th>Status</th>
                {allowed && <th>Review</th>}
              </tr>
            </thead>
            <tbody>
              {queue.map((request) => (
                <tr key={request.id}>
                  <td><strong>{request.queuePosition}</strong></td>
                  <td>{request.id}</td>
                  <td>{request.type}</td>
                  <td>{request.name || request.patientName}</td>
                  <td>{request.phone}<br /><span className="form-hint">{request.email}</span></td>
                  <td>{request.location}</td>
                  <td><span className="badge badge-blood">{request.bloodGroup}</span><br /><span className="form-hint">{request.component}</span></td>
                  <td>{request.unitsNeeded}</td>
                  <td><span className="badge badge-danger">{request.priority}</span></td>
                  <td>{formatDateTime(request.createdAt)}</td>
                  <td>
                    {allowed && request.requisition ? (
                      request.requisition.dataUrl ? (
                        <a className="link-button" href={request.requisition.dataUrl} target="_blank" rel="noreferrer" download={request.requisition.name}>
                          <FileText size={14} /> {request.requisition.name}
                        </a>
                      ) : (
                        <span className="form-hint">{request.requisition.name}</span>
                      )
                    ) : (
                      <span className="form-hint">Restricted</span>
                    )}
                  </td>
                  <td><StatusBadge status={request.status} /></td>
                  {allowed && (
                    <td>
                      <div className="row-actions">
                        <button type="button" className="btn btn-soft-success btn-sm" onClick={() => handleApprove(request)}>
                          <CheckCircle2 size={13} /> Approve
                        </button>
                        <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => setRejecting(request)}>
                          <XCircle size={13} /> Reject
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {queue.length === 0 && <tr><td colSpan={13}><div className="table-empty">No requests are awaiting review.</div></td></tr>}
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
