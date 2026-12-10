import React, { useState } from 'react';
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
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const { bloodRequests, notifications } = useMockState();
  const mine = bloodRequests.filter((request) => request.ownerId === user?.ownerId || request.ownerId === user?.email);
  const myNotifications = notifications.filter((item) => item.ownerId === user?.ownerId || item.ownerId === user?.email);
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
            <StatCard label="Approved" value={mine.filter((r) => r.status === 'approved').length} helper="Approved by a blood bank" icon={Database} tone="success" />
            <StatCard label="Notifications" value={myNotifications.length} helper="Updates on your requests" icon={Bell} tone="info" />
          </div>
          <div className="card">
            <div className="card-header"><div><div className="card-title">Welcome to your patient portal</div><div className="card-subtitle">Submit a blood requisition with a prescription, then track its status here.</div></div></div>
            <div className="card-body"><button type="button" className="btn btn-primary" onClick={() => setTab('new')}>Request blood</button></div>
          </div>
        </>
      )}
      {tab === 'new' && <RequestForm type="patient" user={user} onComplete={() => setTab('requests')} />}
      {tab === 'requests' && <MyRequests ownerId={user?.ownerId || user?.email} />}
      {tab === 'availability' && <SharedInventoryTable compact />}
      {tab === 'notifications' && <NotificationsPanel ownerId={user?.ownerId || user?.email} />}
    </DashboardLayout>
  );
}
