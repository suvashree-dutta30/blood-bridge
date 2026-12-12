import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Building2,
  ClipboardList,
  Clock,
  Database,
  FlaskConical,
  LayoutDashboard,
  ShieldCheck,
  Users,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { BLOOD_REQUESTS, DONORS, INVENTORY, NETWORK_HOSPITALS, BLOOD_BANKS, EXPIRING_STOCK } from '../data/mockData';
import { formatDate } from '../utils/formatters';
import { fetchHospitals, fetchBloodBanks, fetchSharedInventory } from '../services/api';
import { HospitalsContent } from './Hospitals';
import { BloodBanksContent } from './BloodBanks';
import { InventoryContent } from './Inventory';
import { DonorsContent } from './Donors';
import { RequestsContent } from './Requests';
import { ExpiryMonitoringContent } from './ExpiryMonitoring';
import { ReportsContent } from './Reports';
import { ApprovalsContent } from './Approvals';

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'hospitals', label: 'Hospitals', icon: Building2 },
  { id: 'bloodbanks', label: 'Blood Banks', icon: FlaskConical },
  { id: 'inventory', label: 'Blood Inventory', icon: Database },
  { id: 'donors', label: 'Donors', icon: Users },
  { id: 'requests', label: 'Requests & Reservations', icon: ClipboardList, badge: 1 },
  { id: 'expiry', label: 'Expiring Stock', icon: Clock, badge: 3 },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'approvals', label: 'Institution Approvals', icon: ShieldCheck },
];

const TITLES = {
  overview: { title: 'Network Operations Dashboard', subtitle: 'Central overview of the BloodBridge network' },
  hospitals: { title: 'Hospital Management', subtitle: 'Registered hospitals in the network' },
  bloodbanks: { title: 'Blood Bank Management', subtitle: 'Blood banks connected to the network' },
  inventory: { title: 'Blood Inventory', subtitle: 'Centralized network-wide stock ledger' },
  donors: { title: 'Donor Management', subtitle: 'Registered blood donors' },
  requests: { title: 'Blood Requests & Reservations', subtitle: 'Medically coordinated request workflow' },
  expiry: { title: 'Expiring Stock Monitoring', subtitle: 'Stock approaching expiry needs allocation' },
  reports: { title: 'Reports & Analytics', subtitle: 'Network insights and demand analytics' },
  approvals: { title: 'Institution Approvals', subtitle: 'Hospital and blood bank onboarding' },
};

export default function DashboardOverview() {
  const { user, logout, isPreview } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get('tab');
      return NAV_ITEMS.some((item) => item.id === requested) ? requested : 'overview';
    } catch {
      return 'overview';
    }
  });
  const [realStats, setRealStats] = useState({ hospitals: null, banks: null, units: null });
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    if (isPreview || activeTab !== 'overview') return;
    setStatsLoading(true);
    Promise.all([fetchHospitals(0, 1), fetchBloodBanks(0, 1), fetchSharedInventory({ size: 200 })])
      .then(([h, b, inv]) => {
        const invItems = inv?.content || [];
        const units = invItems.reduce((s, i) => s + (Number(i.availableUnits) || 0), 0);
        setRealStats({
          hospitals: typeof h?.totalElements === 'number' ? h.totalElements : (h?.content?.length ?? 0),
          banks: typeof b?.totalElements === 'number' ? b.totalElements : (b?.content?.length ?? 0),
          units,
        });
      })
      .catch(() => setRealStats({ hospitals: '—', banks: '—', units: '—' }))
      .finally(() => setStatsLoading(false));
  }, [isPreview, activeTab]);

  const unitsInStock = isPreview ? INVENTORY.reduce((sum, item) => sum + (item.units || 0), 0) : (realStats.units ?? (statsLoading ? '…' : '—'));

  const handleSelect = (id) => {
    setActiveTab(id);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const meta = TITLES[activeTab] || TITLES.overview;

  return (
    <DashboardLayout
      roleTitle="Central Network Admin"
      entityName={user?.institutionName || 'BloodBridge Network'}
      entityMeta="Central Medical Grid · Mumbai"
      navItems={NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={handleSelect}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
      headerActions={
        <button type="button" className="btn btn-outline btn-sm" onClick={handleLogout}>
          Back to Sign In
        </button>
      }
    >
      {activeTab === 'overview' ? (
        <>
          <div className="stats-grid">
            <StatCard label="Network Hospitals" value={isPreview ? NETWORK_HOSPITALS.length : (realStats.hospitals ?? '…')} helper={isPreview ? 'Registered on BloodBridge' : 'From backend (registered)'} icon={Building2} tone="primary" />
            <StatCard label="Blood Banks" value={isPreview ? BLOOD_BANKS.length : (realStats.banks ?? '…')} helper={isPreview ? 'Connected partners' : 'From backend'} icon={FlaskConical} tone="secondary" />
            <StatCard label="Units in Stock" value={unitsInStock} helper={isPreview ? 'Across all network banks' : 'From shared inventory API'} icon={Database} tone="info" />
            <StatCard label="Registered Donors" value={isPreview ? DONORS.length : '—'} helper={isPreview ? 'Active donor pool' : 'Not exposed by backend API'} icon={Users} tone="success" />
          </div>

          <div className="dashboard-two-col">
            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Recent Blood Requests</div>
                  <div className="card-subtitle">{isPreview ? 'Latest medically coordinated requests' : 'View live requests in the Requests tab'}</div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('requests')}>
                  View all
                </button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {isPreview ? BLOOD_REQUESTS.slice(0, 3).map((request) => (
                  <div key={request.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-secondary)' }}>{request.patientName} · {request.bloodGroup}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{NETWORK_HOSPITALS.find((h) => h.id === request.hospitalId)?.name} · {request.unitsNeeded} units · {request.requestedBy}</div>
                    </div>
                    <StatusBadge status={request.status} />
                  </div>
                )) : (
                  <p className="form-hint" style={{ margin: 0 }}>Open the <strong>Requests &amp; Reservations</strong> tab to see live blood requests from the backend.</p>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <div>
                  <div className="card-title">Expiring Soon</div>
                  <div className="card-subtitle">{isPreview ? 'Within 30 days of expiry' : 'See Expiry Monitoring tab for live data'}</div>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setActiveTab('expiry')}>
                  Review
                </button>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {isPreview ? EXPIRING_STOCK.map((item) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--color-secondary)' }}>{item.bloodGroup} · {item.component}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{item.units} units · expires {formatDate(item.expiryDate)}</div>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                )) : (
                  <p className="form-hint" style={{ margin: 0 }}>Open the <strong>Expiry Monitoring</strong> tab to review live expiring stock from shared inventory.</p>
                )}
              </div>
            </div>
          </div>
        </>
      ) : null}

      {activeTab === 'hospitals' && <HospitalsContent />}
      {activeTab === 'bloodbanks' && <BloodBanksContent />}
      {activeTab === 'inventory' && <InventoryContent />}
      {activeTab === 'donors' && <DonorsContent />}
      {activeTab === 'requests' && <RequestsContent />}
      {activeTab === 'expiry' && <ExpiryMonitoringContent />}
      {activeTab === 'reports' && <ReportsContent />}
      {activeTab === 'approvals' && <ApprovalsContent />}
    </DashboardLayout>
  );
}
