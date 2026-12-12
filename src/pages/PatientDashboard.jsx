import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, ClipboardList, Database, FilePlus2, LayoutDashboard } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/common/StatCard';
import RequestForm from '../components/roles/RequestForm';
import MyRequests from '../components/roles/MyRequests';
import SharedInventoryTable from '../components/roles/SharedInventoryTable';
import NotificationsPanel from '../components/roles/NotificationsPanel';
import { useAuth } from '../context/AuthContext';
import { useMockState } from '../data/mockService';
import { fetchMyBloodRequests, fetchNotifications } from '../services/api';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'new', label: 'New Blood Request', icon: FilePlus2 },
  { id: 'requests', label: 'My Requests', icon: ClipboardList },
  { id: 'availability', label: 'Blood Availability', icon: Database },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const TITLES = {
  overview: ['Patient Dashboard', 'Request blood and track your own requisitions'],
  new: ['New Blood Request', 'Submit a requisition with a doctor’s prescription'],
  requests: ['My Requests', 'Private view of requests you submitted'],
  availability: ['Shared Blood Availability', 'Read-only network stock view'],
  notifications: ['Notifications', 'Approval, rejection, and recommendation updates'],
};

export default function PatientDashboard() {
  const { user, logout, isPreview } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const mock = useMockState();

  const [realRequests, setRealRequests] = useState(null);
  const [realNotifications, setRealNotifications] = useState(null);
  const [loadingReq, setLoadingReq] = useState(false);
  const [loadingNotif, setLoadingNotif] = useState(false);
  const [errReq, setErrReq] = useState('');
  const [errNotif, setErrNotif] = useState('');

  useEffect(() => {
    if (isPreview) return;
    setLoadingReq(true);
    setErrReq('');
    fetchMyBloodRequests(0, 50)
      .then((data) => setRealRequests(data))
      .catch(() => setErrReq('Could not load your requests from the server.'))
      .finally(() => setLoadingReq(false));
  }, [isPreview, tab]);

  useEffect(() => {
    if (isPreview) return;
    if (tab !== 'notifications' && tab !== 'overview') return;
    setLoadingNotif(true);
    setErrNotif('');
    fetchNotifications(0, 20)
      .then((data) => setRealNotifications(data))
      .catch(() => setErrNotif('Could not load notifications.'))
      .finally(() => setLoadingNotif(false));
  }, [isPreview, tab]);

  const mine = isPreview
    ? mock.bloodRequests.filter((request) => request.ownerId === user?.ownerId || request.ownerId === user?.email)
    : (realRequests?.content || []);
  const myNotifications = isPreview
    ? mock.notifications.filter((item) => item.ownerId === user?.ownerId || item.ownerId === user?.email)
    : (realNotifications?.content || []);
  const [title, subtitle] = TITLES[tab] || TITLES.overview;

  return (
    <DashboardLayout
      roleTitle="Patient Portal"
      entityName={user?.name || 'Patient'}
      entityMeta={user?.email}
      navItems={NAV}
      activeTab={tab}
      onSelectTab={setTab}
      pageTitle={title}
      pageSubtitle={subtitle}
      headerActions={<button type="button" className="btn btn-outline btn-sm" onClick={() => { logout(); navigate('/login'); }}>Sign out</button>}
    >
      {tab === 'overview' && (
        <>
          <div className="stats-grid">
            <StatCard label="My Requests" value={mine.length} helper="Submitted by you" icon={ClipboardList} tone="primary" />
            <StatCard label="Approved" value={mine.filter((r) => String(r.status || '').toLowerCase() === 'approved' || String(r.status || '').toLowerCase() === 'fulfilled').length} helper="Approved/fulfilled" icon={Database} tone="success" />
            <StatCard label="Notifications" value={myNotifications.length} helper="Updates" icon={Bell} tone="info" />
          </div>
          {errReq && <div className="form-error" role="alert">{errReq}</div>}
          <div className="card">
            <div className="card-header"><div><div className="card-title">Welcome to your patient portal</div><div className="card-subtitle">Submit a blood requisition (stored in the database for real accounts).</div></div></div>
            <div className="card-body"><button type="button" className="btn btn-primary" onClick={() => setTab('new')}>Request blood</button></div>
          </div>
        </>
      )}
      {tab === 'new' && <RequestForm type="patient" user={user} onComplete={() => { setTab('requests'); if (!isPreview) { fetchMyBloodRequests(0, 50).then(setRealRequests).catch(() => {}); } }} />}
      {tab === 'requests' && <MyRequests ownerId={user?.ownerId || user?.email} realMode={!isPreview} realRequestsData={realRequests} loading={loadingReq} error={errReq} />}
      {tab === 'availability' && <SharedInventoryTable compact />}
      {tab === 'notifications' && (
        <>
          {errNotif && <div className="form-error" role="alert">{errNotif}</div>}
          {loadingNotif && <p>Loading notifications…</p>}
          {!loadingNotif && <NotificationsPanel ownerId={user?.ownerId || user?.email} realNotifications={!isPreview ? (realNotifications?.content || []) : null} />}
        </>
      )}
    </DashboardLayout>
  );
}
