import React from 'react';
import { ShieldCheck } from 'lucide-react';
import StatusBadge from '../components/common/StatusBadge';
import { mockActions, useMockState } from '../data/mockService';

export function ApprovalsContent() {
  const { institutionApprovals } = useMockState();

  const handleReview = (id, status) => {
    mockActions.setInstitutionApproval(id, status, status === 'approved' ? 'Approval granted.' : 'Request rejected.');
    mockActions.pushNotification(`Institution approval ${id} ${status}.`, 'admin');
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Institution Approvals</div>
          <div className="card-subtitle">Hospital and blood bank onboarding requests</div>
        </div>
      </div>
      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Institution</th>
                <th>Type</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Review</th>
              </tr>
            </thead>
            <tbody>
              {institutionApprovals.map((approval) => (
                <tr key={approval.id}>
                  <td style={{ fontWeight: 600, color: 'var(--color-secondary)' }}>{approval.institutionName}</td>
                  <td><span className="badge badge-blood">{approval.institutionType}</span></td>
                  <td>{approval.submittedAt}</td>
                  <td><StatusBadge status={approval.status} /></td>
                  <td>
                    {approval.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button type="button" className="btn btn-soft-success btn-sm" onClick={() => handleReview(approval.id, 'approved')}>Approve</button>
                        <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => handleReview(approval.id, 'rejected')}>Reject</button>
                      </div>
                    ) : (
                      <span style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Reviewed {approval.reviewedAt || '—'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
