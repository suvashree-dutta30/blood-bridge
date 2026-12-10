import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ClipboardList, CreditCard, Database, History, LayoutDashboard, ShieldCheck } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import RequestQueue from '../components/roles/RequestQueue';
import InventoryManager from '../components/roles/InventoryManager';
import SharedInventoryTable from '../components/roles/SharedInventoryTable';
import PaymentsPanel from '../components/roles/PaymentsPanel';
import NotificationsPanel from '../components/roles/NotificationsPanel';
import { useAuth } from '../context/AuthContext';
import { useMockState, getRequestQueue } from '../data/mockService';
import { formatDateTime } from '../utils/formatters';

const baseNav = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queue', label: 'Incoming Requests', icon: ClipboardList },
  { id: 'inventory', label: 'My Inventory', icon: Database },
  { id: 'availability', label: 'Shared Availability', icon: ShieldCheck },
  { id: 'history', label: 'Audit History', icon: History },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

export default function BloodBankDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const state = useMockState();
  const isPrivate = user?.bankType === 'private';
  const bankId = user?.bankId || user?.ownerId;
  const bank = state.bloodBanks.find((item) => item.id === bankId);
  const navItems = isPrivate ? [...baseNav, { id: 'payments', label: 'Payments', icon: CreditCard }] : baseNav;
  const own = state.inventory.filter((item) => (item.bankId || item.source) === bankId);
  const queue = getRequestQueue(state.bloodRequests);
  const titles = {
    overview: [`${isPrivate ? 'Private' : 'Government'} Blood Bank Dashboard`, bank?.name || 'Blood bank control centre'],
    queue: ['Incoming Blood Requests', 'Priority queue with manual review and approval'],
    inventory: ['My Inventory', 'Only this blood bank can edit these records'],
    availability: ['Shared Blood Availability', 'Read-only consolidated network stock'],
    history: ['Audit History', 'Stock, approval, rejection, and issue activity'],
    notifications: ['Notifications', 'Requester and network updates'],
    payments: ['Payment Management', 'Private blood bank sandbox payment records'],
  };
  const [title, subtitle] = titles[tab] || titles.overview;

  return (
    <DashboardLayout
      roleTitle={isPrivate ? 'Private Blood Bank / Agency' : 'Government Blood Bank'}
      entityName={user?.institutionName || user?.name || 'Blood Bank'}
      entityMeta={`${bank?.city || ''} · ${isPrivate ? 'Private' : 'Government'}`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      pageTitle={title}
      pageSubtitle={subtitle}
      headerActions={<button type="button" className="btn btn-outline btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>}
    >
      {tab === 'overview' && (
        <>
          <div className="stats-grid">
            <StatCard label="Pending Queue" value={queue.length} helper="Requests awaiting review" icon={ClipboardList} tone="warning" />
            <StatCard label="Available Units" value={own.reduce((sum, item) => sum + item.availableUnits, 0)} helper="In your own batches" icon={Database} tone="success" />
            <StatCard label="Reserved Units" value={own.reduce((sum, item) => sum + item.reservedUnits, 0)} helper="Held for approved requests" icon={ShieldCheck} tone="info" />
            <StatCard label="My Batches" value={own.length} helper="Owned by this blood bank" icon={Database} tone="primary" />
          </div>
          <div className="card">
            <div className="card-header"><div><div className="card-title">Panel classification</div><div className="card-subtitle">Government and private banks share availability but never share editable inventory</div></div></div>
            <div className="card-body role-stack">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead><tr><th>Blood Bank</th><th>Classification</th><th>Location</th><th>Available</th><th>Editable by you</th></tr></thead>
                  <tbody>
                    {state.bloodBanks.map((item) => {
                      const units = state.inventory.filter((inv) => (inv.bankId || inv.source) === item.id).reduce((sum, inv) => sum + inv.availableUnits, 0);
                      return (
                        <tr key={item.id}>
                          <td>{item.name}</td>
                          <td><span className={`badge ${item.type === 'government' ? 'badge-info' : 'badge-neutral'}`}>{item.type}</span></td>
                          <td>{item.city}</td>
                          <td>{units} units</td>
                          <td>{item.id === bankId ? <StatusBadge status="approved" /> : <span className="form-hint">No — read only</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
      {tab === 'queue' && <RequestQueue bankId={bankId} reviewer={user?.name || bankId} />}
      {tab === 'inventory' && <InventoryManager bankId={bankId} />}
      {tab === 'availability' && <SharedInventoryTable />}
      {tab === 'history' && (
        <div className="card">
          <div className="card-header"><div><div className="card-title">Audit history</div><div className="card-subtitle">Recent network activity</div></div></div>
          <div className="card-body role-stack">
            {(state.auditLogs || []).slice(0, 40).map((entry) => (
              <div key={entry.id} className="history-row">
                <History size={14} aria-hidden="true" />
                <div><strong>{entry.action}</strong><div className="form-hint">{entry.detail}</div></div>
                <span className="form-hint">{formatDateTime(entry.at)}</span>
              </div>
            ))}
            {(!state.auditLogs || state.auditLogs.length === 0) && <div className="empty-state">No audit events recorded yet.</div>}
          </div>
        </div>
      )}
      {tab === 'notifications' && <NotificationsPanel ownerId={bankId} />}
      {tab === 'payments' && isPrivate && <PaymentsPanel bankId={bankId} />}
    </DashboardLayout>
  );
}
