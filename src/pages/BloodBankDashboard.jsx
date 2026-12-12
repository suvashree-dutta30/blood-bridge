import React, { useEffect, useState } from 'react';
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
import ProfileEditor from '../components/roles/ProfileEditor';
import { useAuth } from '../context/AuthContext';
import { useMockState, getRequestQueue } from '../data/mockService';
import { formatDateTime } from '../utils/formatters';
import { fetchBloodBankMyRequests, fetchMyInventory, fetchNotifications, fetchInventoryTransactions, fetchMyBloodBankProfile, updateMyBloodBankProfile } from '../services/api';

const baseNav = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'queue', label: 'Incoming Requests', icon: ClipboardList },
  { id: 'inventory', label: 'My Inventory', icon: Database },
  { id: 'availability', label: 'Shared Availability', icon: ShieldCheck },
  { id: 'history', label: 'Audit History', icon: History },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const PROFILE_FIELDS = [
  { key: 'name', label: 'Blood bank name' },
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'district', label: 'District' },
  { key: 'state', label: 'State' },
  { key: 'contactPhone', label: 'Contact phone' },
  { key: 'contactEmail', label: 'Contact email' },
];

export default function BloodBankDashboard() {
  const { user, logout, isPreview } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const state = useMockState();
  const isPrivate = user?.bankType === 'private' || user?.role === 'PRIVATE_BLOOD_BANK';
  const bankId = user?.bankId || user?.ownerId;

  const [realRequests, setRealRequests] = useState(null);
  const [realInventory, setRealInventory] = useState(null);
  const [realNotifications, setRealNotifications] = useState(null);
  const [realTransactions, setRealTransactions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoading(true);
    setError('');
    Promise.all([
      fetchBloodBankMyRequests(0, 50).catch(() => null),
      fetchMyInventory(0, 100).catch(() => null),
      fetchNotifications(0, 20).catch(() => null),
      fetchInventoryTransactions(0, 30).catch(() => null),
    ])
      .then(([reqs, inv, notifs, txns]) => {
        setRealRequests(reqs);
        setRealInventory(inv);
        setRealNotifications(notifs);
        setRealTransactions(txns);
      })
      .finally(() => setLoading(false));
  }, [isPreview]);

  const bank = isPreview ? state.bloodBanks.find((item) => item.id === bankId) : null;
  const roleNav = isPreview ? baseNav : [...baseNav, { id: 'profile', label: 'Profile', icon: ShieldCheck }];
  const navItems = isPrivate ? [...roleNav, { id: 'payments', label: 'Payments', icon: CreditCard }] : roleNav;

  const ownMock = state.inventory.filter((item) => (item.bankId || item.source) === bankId);
  const ownReal = realInventory?.content || [];
  const own = isPreview ? ownMock : ownReal;

  const queueMock = getRequestQueue(state.bloodRequests);
  const queueReal = realRequests?.content || [];
  const queueCount = isPreview ? queueMock.length : queueReal.filter(r => String(r.status || '').toLowerCase() === 'pending' || String(r.status || '').toLowerCase() === 'in review').length;

  const titles = {
    overview: [`${isPrivate ? 'Private' : 'Government'} Blood Bank Dashboard`, bank?.name || user?.institutionName || 'Blood bank control centre'],
    queue: ['Incoming Blood Requests', 'Priority queue (real data when signed in)'],
    inventory: ['My Inventory', 'Manage your blood bank stock'],
    availability: ['Shared Blood Availability', 'Read-only consolidated network stock'],
    history: ['Audit History', 'Recent inventory transactions (real) / mock audit (preview)'],
    notifications: ['Notifications', 'Requester and network updates'],
    payments: ['Payment Management', 'Private blood bank sandbox payment records'],
    profile: ['Blood Bank Profile', 'View and update your institution details'],
  };
  const [title, subtitle] = titles[tab] || titles.overview;

  return (
    <DashboardLayout
      roleTitle={isPrivate ? 'Private Blood Bank / Agency' : 'Government Blood Bank'}
      entityName={user?.institutionName || user?.name || 'Blood Bank'}
      entityMeta={`${(bank?.city || user?.city || '')} · ${isPrivate ? 'Private' : 'Government'}`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      pageTitle={title}
      pageSubtitle={subtitle}
      headerActions={<button type="button" className="btn btn-outline btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>}
    >
      {tab === 'overview' && (
        <>
          {error && <div className="form-error" role="alert">{error}</div>}
          {loading && <p>Loading dashboard data…</p>}
          <div className="stats-grid">
            <StatCard label="Pending/Review Queue" value={queueCount} helper="Requests awaiting review" icon={ClipboardList} tone="warning" />
            <StatCard label="Available Units" value={(own || []).reduce((sum, item) => sum + (item.availableUnits || item.units || 0), 0)} helper="In your own batches" icon={Database} tone="success" />
            <StatCard label="Reserved Units" value={(own || []).reduce((sum, item) => sum + (item.reservedUnits || 0), 0)} helper="Held for approved requests" icon={ShieldCheck} tone="info" />
            <StatCard label="My Batches" value={(own || []).length} helper="Owned by this blood bank" icon={Database} tone="primary" />
          </div>
          <div className="card">
            <div className="card-header"><div><div className="card-title">Panel note</div><div className="card-subtitle">Preview uses mock data; signed-in blood bank users see data from the server.</div></div></div>
          </div>
        </>
      )}
      {tab === 'queue' && <RequestQueue bankId={bankId} reviewer={user?.name || bankId} realMode={!isPreview} realRequests={queueReal} onRefresh={() => fetchBloodBankMyRequests(0,50).then(setRealRequests).catch(()=>{})} />}
      {tab === 'inventory' && <InventoryManager bankId={bankId} realMode={!isPreview} realInventory={ownReal} onRefresh={() => fetchMyInventory(0,100).then(setRealInventory).catch(()=>{})} />}
      {tab === 'availability' && <SharedInventoryTable />}
      {tab === 'history' && (
        <div className="card">
          <div className="card-header"><div><div className="card-title">Audit / Transaction history</div><div className="card-subtitle">Real inventory transactions when signed in; mock audit in preview</div></div></div>
          <div className="card-body role-stack">
            {isPreview ? (
              (state.auditLogs || []).slice(0, 40).map((entry) => (
                <div key={entry.id} className="history-row">
                  <History size={14} aria-hidden="true" />
                  <div><strong>{entry.action}</strong><div className="form-hint">{entry.detail}</div></div>
                  <span className="form-hint">{formatDateTime(entry.at)}</span>
                </div>
              ))
            ) : (
              (realTransactions?.content || []).map((t) => (
                <div key={t.id} className="history-row">
                  <History size={14} aria-hidden="true" />
                  <div><strong>{t.type}</strong><div className="form-hint">{t.reason || '—'} (by {t.performedBy || 'system'})</div></div>
                  <span className="form-hint">{formatDateTime(t.createdAt)}</span>
                </div>
              ))
            )}
            {!isPreview && (!realTransactions?.content || realTransactions.content.length === 0) && <div className="empty-state">No transactions found.</div>}
            {isPreview && (!state.auditLogs || state.auditLogs.length === 0) && <div className="empty-state">No audit events recorded yet.</div>}
          </div>
        </div>
      )}
      {tab === 'notifications' && <NotificationsPanel ownerId={bankId} realNotifications={!isPreview ? (realNotifications?.content || []) : null} />}
      {tab === 'payments' && isPrivate && <PaymentsPanel bankId={bankId} />}
      {tab === 'profile' && !isPreview && (
        <ProfileEditor
          title="Blood bank profile"
          subtitle="Backed by /api/blood-banks/me (ownership and role enforced by the server)"
          fields={PROFILE_FIELDS}
          loadProfile={fetchMyBloodBankProfile}
          saveProfile={updateMyBloodBankProfile}
        />
      )}
    </DashboardLayout>
  );
}
