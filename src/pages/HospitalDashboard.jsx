import React, { useState } from 'react';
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
import { useAuth } from '../context/AuthContext';
import { useMockState } from '../data/mockService';
import { haversineDistance } from '../utils/formatters';

const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'new', label: 'New Requisition', icon: FilePlus2 },
  { id: 'requests', label: 'Our Requests', icon: ClipboardList },
  { id: 'availability', label: 'Shared Availability', icon: Database },
  { id: 'banks', label: 'Blood Bank Directory', icon: MapPin },
  { id: 'notifications', label: 'Notifications', icon: Bell },
];

const TITLES = {
  overview: ['Hospital Dashboard', 'Coordinate requisitions and view shared stock'],
  new: ['Hospital Blood Requisition', 'Submit an official request with a requisition document'],
  requests: ['Our Requests', 'Requests submitted by your hospital'],
  availability: ['Shared Blood Availability', 'Read-only stock view across all blood banks'],
  banks: ['Blood Bank Directory', 'Government and private banks with distance and stock status'],
  notifications: ['Notifications', 'Approval and rejection updates'],
};

export default function HospitalDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const state = useMockState();
  const mine = state.bloodRequests.filter((request) => request.ownerId === user?.ownerId || request.hospitalId === user?.ownerId);
  const myNotifications = state.notifications.filter((item) => item.ownerId === user?.ownerId);
  const [title, subtitle] = TITLES[tab] || TITLES.overview;
  const latest = mine[0];

  return (
    <DashboardLayout
      roleTitle="Hospital Portal"
      entityName={user?.institutionName || user?.name || 'Hospital'}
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
            <StatCard label="Our Requests" value={mine.length} helper="Submitted by this hospital" icon={ClipboardList} tone="primary" />
            <StatCard label="Approved" value={mine.filter((r) => r.status === 'approved').length} helper="Confirmed by blood banks" icon={Database} tone="success" />
            <StatCard label="Registered Banks" value={state.bloodBanks.length} helper="Government and private" icon={Building2} tone="info" />
            <StatCard label="Notifications" value={myNotifications.length} helper="Recent updates" icon={Bell} tone="warning" />
          </div>
          <div className="card">
            <div className="card-header"><div><div className="card-title">Submit a requisition</div><div className="card-subtitle">Hospital requests are reviewed manually by authorized blood bank staff.</div></div></div>
            <div className="card-body"><button type="button" className="btn btn-primary" onClick={() => setTab('new')}>Create requisition</button></div>
          </div>
        </>
      )}
      {tab === 'new' && <RequestForm type="hospital" user={user} onComplete={() => setTab('requests')} />}
      {tab === 'requests' && <MyRequests ownerId={user?.ownerId} />}
      {tab === 'availability' && <SharedInventoryTable />}
      {tab === 'banks' && (
        <div className="role-stack">
          <div className="card">
            <div className="card-header"><div><div className="card-title">Registered blood banks</div><div className="card-subtitle">Distances calculated from your hospital location</div></div></div>
            <div className="card-body role-stack">
              <div className="table-wrapper">
                <table className="data-table">
                  <thead><tr><th>Bank</th><th>Type</th><th>City</th><th>Distance</th><th>Contact</th><th>Availability</th></tr></thead>
                  <tbody>
                    {state.bloodBanks.map((bank) => {
                      const units = state.inventory
                        .filter((item) => (item.bankId || item.source) === bank.id && item.availableUnits > 0)
                        .reduce((sum, item) => sum + item.availableUnits, 0);
                      return (
                        <tr key={bank.id}>
                          <td>{bank.name}</td>
                          <td><span className={`badge ${bank.type === 'government' ? 'badge-info' : 'badge-neutral'}`}>{bank.type}</span></td>
                          <td>{bank.city}</td>
                          <td>{haversineDistance(user?.lat, user?.lon, bank.lat, bank.lon)} km</td>
                          <td>{bank.contact}</td>
                          <td><StatusBadge status={units > 0 ? 'available' : 'critical'} /> {units} units</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          {latest && <BankFinder request={latest} />}
        </div>
      )}
      {tab === 'notifications' && <NotificationsPanel ownerId={user?.ownerId} />}
    </DashboardLayout>
  );
}
