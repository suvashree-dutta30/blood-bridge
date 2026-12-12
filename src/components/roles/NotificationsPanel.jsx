import React from 'react';
import { Bell } from 'lucide-react';
import { useMockState } from '../../data/mockService';
import { formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../context/AuthContext';

export default function NotificationsPanel({ ownerId, realNotifications = null }) {
  const { isPreview } = useAuth();
  const { notifications } = useMockState();
  const rows = isPreview
    ? (notifications || []).filter((item) => item.ownerId === ownerId || item.ownerId === 'network')
    : (realNotifications || []).map((n) => ({
        id: n.id,
        message: n.message,
        audience: n.type || '',
        createdAt: n.createdAt,
      }));

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div className="card-title">Notifications</div>
          <div className="card-subtitle">Request approvals, rejections, and updates</div>
        </div>
      </div>
      <div className="card-body role-stack">
        {rows.map((item) => (
          <div key={item.id} className="history-row">
            <Bell size={15} aria-hidden="true" />
            <div><strong>{item.message}</strong><div className="form-hint">{item.audience}</div></div>
            <span className="form-hint">{formatDateTime(item.createdAt)}</span>
          </div>
        ))}
        {rows.length === 0 && <div className="empty-state">No notifications yet.</div>}
      </div>
    </div>
  );
}
