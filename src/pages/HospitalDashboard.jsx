import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Building2, ClipboardList, Database, FilePlus2, LayoutDashboard, MapPin } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import RequestForm from '../components/roles/RequestForm';
import MyRequests from '../components/roles/MyRequests';
import SharedInventoryTable from '../components/roles/SharedInventoryTable';
import NotificationsPanel from '../components/roles/NotificationsPanel';
import BankFinder from '../components/roles/BankFinder';
import ProfileEditor from '../components/roles/ProfileEditor';
import { useAuth } from '../context/AuthContext';
import { useMockState } from '../data/mockService';
import { haversineDistance } from '../utils/formatters';
import { fetchHospitalMyRequests, fetchNotifications, fetchBloodBanks, fetchMyHospitalProfile, updateMyHospitalProfile } from '../services/api';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'new', label: 'New Requisition', icon: FilePlus2 },
  { id: 'requests', label: 'Our Requests', icon: ClipboardList },
  { id: 'availability', label: 'Shared Availability', icon: Database },
  { id: 'banks', label: 'Blood Bank Directory', icon: MapPin },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const PROFILE_FIELDS = [
  { key: 'name', label: 'Hospital name' },
  { key: 'registrationNumber', label: 'Registration number' },
  { key: 'address', label: 'Address' },
  { key: 'city', label: 'City' },
  { key: 'district', label: 'District' },
  { key: 'state', label: 'State' },
  { key: 'contactPhone', label: 'Contact phone' },
  { key: 'contactEmail', label: 'Contact email' },
  { key: 'beds', label: 'Beds', type: 'number' },
];

const TITLES = {
  overview: ['Hospital Dashboard', 'Coordinate requisitions and view shared stock'],
  new: ['Hospital Blood Requisition', 'Submit an official request with a requisition document'],
  requests: ['Our Requests', 'Requests submitted by your hospital'],
  availability: ['Shared Blood Availability', 'Read-only stock view across all blood banks'],
  banks: ['Blood Bank Directory', 'Government and private banks with distance and stock status'],
  notifications: ['Notifications', 'Approval and rejection updates'],
  profile: ['Hospital Profile', 'View and update your institution details'],
};

export default function HospitalDashboard() {
  const { user, logout, isPreview } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const state = useMockState();

  const [realRequests, setRealRequests] = useState(null);
  const [realNotifications, setRealNotifications] = useState(null);
  const [realBanks, setRealBanks] = useState(null);
  const [loadingReq, setLoadingReq] = useState(false);
  const [errReq, setErrReq] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoadingReq(true);
    setErrReq('');
    fetchHospitalMyRequests(0, 50)
      .then((data) => setRealRequests(data))
      .catch(() => setErrReq('Could not load requests from the server.'))
      .finally(() => setLoadingReq(false));
  }, [isPreview, tab]);

  useEffect(() => {
    if (isPreview) return;
    if (tab !== 'notifications' && tab !== 'overview') return;
    fetchNotifications(0, 20).then(setRealNotifications).catch(() => {});
  }, [isPreview, tab]);

  useEffect(() => {
    if (isPreview) return;
    if (tab !== 'banks') return;
    fetchBloodBanks(0, 100).then(setRealBanks).catch(() => {});
  }, [isPreview, tab]);

  const mine = isPreview
    ? state.bloodRequests.filter((request) => request.ownerId === user?.ownerId || request.hospitalId === user?.ownerId)
    : (realRequests?.content || []);
  const myNotifications = isPreview
    ? state.notifications.filter((item) => item.ownerId === user?.ownerId)
    : (realNotifications?.content || []);
  const banksList = isPreview ? state.bloodBanks : (realBanks?.content || []);
  const [title, subtitle] = TITLES[tab] || TITLES.overview;
  const latest = mine[0];
  const navItems = isPreview ? NAV : [...NAV, { id: 'profile', label: 'Profile', icon: Building2 }];

  return (
    <DashboardLayout
      roleTitle="Hospital Portal"
      entityName={user?.institutionName || user?.name || 'Hospital'}
      entityMeta={user?.email}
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
            <StatCard label="Our Requests" value={mine.length} helper="Submitted by this hospital" icon={ClipboardList} tone="primary" />
            <StatCard label="Approved" value={mine.filter((r) => String(r.status || '').toLowerCase() === 'approved' || String(r.status || '').toLowerCase() === 'fulfilled').length} helper="Confirmed" icon={Database} tone="success" />
            <StatCard label="Registered Banks" value={banksList.length} helper="Government and private" icon={Building2} tone="info" />
            <StatCard label="Notifications" value={myNotifications.length} helper="Recent updates" icon={Bell} tone="warning" />
          </div>
          {errReq && <div className="form-error" role="alert">{errReq}</div>}
          <div className="card">
            <div className="card-header"><div><div className="card-title">Submit a requisition</div><div className="card-subtitle">Hospital requests are reviewed by authorized blood bank staff (real requests saved to database when signed in).</div></div></div>
            <div className="card-body"><button type="button" className="btn btn-primary" onClick={() => setTab('new')}>Create requisition</button></div>
          </div>
        </>
      )}
      {tab === 'new' && <RequestForm type="hospital" user={user} onComplete={() => { setTab('requests'); if (!isPreview) { fetchHospitalMyRequests(0, 50).then(setRealRequests).catch(() => {}); } }} />}
      {tab === 'requests' && <MyRequests ownerId={user?.ownerId} realMode={!isPreview} realRequestsData={realRequests} loading={loadingReq} error={errReq} />}
      {tab === 'availability' && <SharedInventoryTable />}
      {tab === 'banks' && (
        <div className="role-stack">
          <div className="card">
            <div className="card-header"><div><div className="card-title">Registered blood banks</div><div className="card-subtitle">From server (preview shows mock list)</div></div></div>
            <div className="card-body role-stack">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead><tr><th>Bank</th><th>Type</th><th>City</th><th>Contact</th></tr></thead>
                  <tbody>
                    {banksList.map((bank) => (
                      <tr key={bank.id}>
                        <td>{bank.name}</td>
                        <td><span className={`badge ${((bank.type || bank.ownershipType || '').toString().toLowerCase() === 'government' || (bank.ownershipType || '') === 'GOVERNMENT') ? 'badge-info' : 'badge-neutral'}`}>{(bank.ownershipType || bank.type || '—').toString()}</span></td>
                        <td>{bank.city || '—'}</td>
                        <td>{bank.contactPhone || bank.contact || '—'}</td>
                      </tr>
                    ))}
                    {banksList.length === 0 && <tr><td colSpan={4}><div className="table-empty">No blood banks found.</div></td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
      {tab === 'notifications' && <NotificationsPanel ownerId={user?.ownerId} realNotifications={!isPreview ? (realNotifications?.content || []) : null} />}
      {tab === 'profile' && !isPreview && (
        <ProfileEditor
          title="Hospital profile"
          subtitle="Backed by /api/hospitals/me (ownership and role enforced by the server)"
          fields={PROFILE_FIELDS}
          loadProfile={fetchMyHospitalProfile}
          saveProfile={updateMyHospitalProfile}
        />
      )}
    </DashboardLayout>
  );
}
