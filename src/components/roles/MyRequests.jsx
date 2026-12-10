import React from 'react';
import { FileText } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

export default function MyRequests({ ownerId }) {
  const { bloodRequests } = useMockState();
  const requests = bloodRequests.filter((request) => request.ownerId === ownerId);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">My requests</div>
          <div className="card-subtitle">Private tracking — only your own request records</div>
        </div>
      </div>
      <div className="card-body role-stack">
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Blood</th>
                <th>Units</th>
                <th>Priority</th>
                <th>Required</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Requisition</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>{request.id}</td>
                  <td><span className="badge badge-blood">{request.bloodGroup}</span><br /><span className="form-hint">{request.component}</span></td>
                  <td>{request.unitsNeeded} / {request.unitsReserved || 0} reserved</td>
                  <td>{request.priority}</td>
                  <td>{formatDateTime(request.requiredDateTime)}</td>
                  <td><StatusBadge status={request.status} /></td>
                  <td>{formatDateTime(request.createdAt)}</td>
                  <td>
                    {request.requisition?.dataUrl ? (
                      <a className="link-button" href={request.requisition.dataUrl} target="_blank" rel="noreferrer" download={request.requisition.name}>
                        <FileText size={13} /> View
                      </a>
                    ) : <span className="form-hint">On file with blood bank</span>}
                  </td>
                </tr>
              ))}
              {requests.length === 0 && <tr><td colSpan={8}><div className="table-empty">You have not submitted any requests.</div></td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
