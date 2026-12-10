import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, Home, ShieldAlert } from 'lucide-react';
import BrandLogo from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';

export default function DashboardLayout({
  roleTitle,
  entityName,
  entityMeta,
  navItems,
  activeTab,
  onSelectTab,
  pageTitle,
  pageSubtitle,
  headerActions,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleSelect = (id) => {
    onSelectTab(id);
    setSidebarOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`dashboard-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Dashboard navigation">
        <div className="sidebar-brand">
          <Link to="/" aria-label="Back to BloodBridge Home">
            <BrandLogo light size="sm" />
          </Link>
          <button
            type="button"
            className="mobile-menu-btn"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'transparent' }}
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <div className="sidebar-role-banner">
          <div className="sidebar-role-label">{roleTitle}</div>
          <div className="sidebar-role-name">{entityName}</div>
          {entityMeta && (
            <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '2px' }}>
              {entityMeta}
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`sidebar-link ${isActive ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <span className="sidebar-link-main">
                  {Icon && <Icon size={17} />}
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge !== null && item.badge !== 0 && (
                  <span className="sidebar-badge">{item.badge}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <Link
            to="/"
            className="sidebar-link"
            style={{ marginBottom: '4px' }}
          >
            <span className="sidebar-link-main">
              <Home size={17} />
              <span>Landing Page</span>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-link"
            style={{ color: '#fca5a5' }}
            onClick={handleLogout}
          >
            <span className="sidebar-link-main">
              <LogOut size={17} />
              <span>Logout</span>
            </span>
          </button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={20} />
            </button>
            <div className="topbar-title-block">
              <h1 className="sheen-heading">{pageTitle}</h1>
              {pageSubtitle && <p className="topbar-subtitle">{pageSubtitle}</p>}
            </div>
          </div>

          <div className="topbar-right">
            <span className="network-tag" title="Central blood network status">
              <ShieldAlert size={13} />
              Network Mode
            </span>
            {headerActions}
          </div>
        </header>

        <main className="dashboard-content">{children}</main>
      </div>
    </div>
  );
}
