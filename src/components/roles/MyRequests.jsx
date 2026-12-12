import React from 'react';
import { FileText } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';

function normalizeMockRequests(bloodRequests, ownerId) {
  return (bloodRequests || []).filter((request) => request.ownerId === ownerId);
}

function normalizeRealRequests(pageData) {
  const items = pageData?.content || (Array.isArray(pageData) ? pageData : []);
  return items.map((r) => ({
    id: r.id,
    bloodGroup: r.bloodGroup,
    component: r.component,
    unitsNeeded: r.requiredUnits ?? r.unitsNeeded ?? 0,
    unitsReserved: r.reservedUnits ?? r.unitsReserved ?? 0,
    priority: typeof r.priority === 'string' ? r.priority : (r.priority || ''),
    requiredDateTime: r.requiredAt || r.requiredDateTime || null,
    status: (r.status || '').toString().toLowerCase(),
    createdAt: r.requestDate || r.createdAt || null,
    requisition: null,
  }));
}

export default function MyRequests({ ownerId, realMode = false, realRequestsData = null, loading = false, error = '' }) {
  const { bloodRequests } = useMockState();
  const requests = realMode ? normalizeRealRequests(realRequestsData) : normalizeMockRequests(bloodRequests, ownerId);

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">My requests</div>
          <div className="card-subtitle">Private tracking — only your own request records</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {error && <div className="form-error" role="alert">{error}</div>}
        {loading && <p>Loading requests…</p>}
        {!loading && (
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
                    <td>{String(request.priority || '').replace(/_/g, ' ')}</td>
                    <td>{formatDateTime(request.requiredDateTime)}</td>
                    <td><StatusBadge status={request.status} /></td>
                    <td>{formatDateTime(request.createdAt)}</td>
                    <td>
                      {request.requisition?.dataUrl ? (
                        <a className="link-button" href={request.requisition.dataUrl} target="_blank" rel="noreferrer" download={request.requisition.name}>
                          <FileText size={13} /> View
                        </a>
                      ) : <span className="form-hint">—</span>}
                    </td>
                  </tr>
                ))}
                {requests.length === 0 && <tr><td colSpan={8}><div className="table-empty">You have not submitted any requests.</div></td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
