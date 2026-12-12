import React from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import GlobalDroplets from './components/common/GlobalDroplets';
import PageTransition from './components/common/PageTransition';
import PublicLayout from './layouts/PublicLayout';
import Home from './pages/Home';
import Login from './pages/Login';
import PasswordHelp from './pages/PasswordHelp';
import Register from './pages/Register';
import RoleAuth from './pages/RoleAuth';
import DashboardOverview from './pages/DashboardOverview';
import PatientDashboard from './pages/PatientDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import BloodBankDashboard from './pages/BloodBankDashboard';
import NetworkMap from './pages/NetworkMap';

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.roleKey)) {
    const homeByRole = { admin: '/dashboard', patient: '/patient/dashboard', hospital: '/hospital/dashboard', bloodbank: '/bloodbank/dashboard' };
    return <Navigate to={homeByRole[user.roleKey] || '/'} replace />;
  }
  return children;
}

function PreviewBanner() {
  const { isPreview, exitPreviewSession, user } = useAuth();
  const navigate = useNavigate();
  if (!isPreview) return null;
  return (
    <div
      style={{
        background: 'linear-gradient(90deg, #7f1d1d, #b91c1c)',
        color: '#fff',
        padding: '8px 16px',
        textAlign: 'center',
        fontSize: '0.85rem',
        fontWeight: 600,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '12px',
        flexWrap: 'wrap',
      }}
      role="status"
      aria-live="polite"
    >
      <span>DEVELOPER PREVIEW MODE — mock data only, no real database changes ({user?.roleLabel || 'Preview'})</span>
      <button
        type="button"
        onClick={() => { exitPreviewSession(); navigate('/login'); }}
        style={{
          background: 'rgba(255,255,255,0.2)',
          border: '1px solid rgba(255,255,255,0.5)',
          color: '#fff',
          padding: '4px 12px',
          borderRadius: '6px',
          cursor: 'pointer',
          fontWeight: 600,
        }}
      >
        Exit Preview
      </button>
    </div>
  );
}

export default function App() {
  const location = useLocation();

  return (
    <AuthProvider>
      <div className="app-shell">
        <PreviewBanner />
        <GlobalDroplets />
        <div className="app-content" key={location.pathname}>
          <PageTransition>
            <Routes location={location}>
              <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
              <Route path="/login" element={<Login />} />
              <Route path="/password-help" element={<PasswordHelp />} />
              <Route path="/register" element={<Register />} />
              <Route path="/map" element={<NetworkMap />} />

              <Route path="/patient/login" element={<RoleAuth roleKey="patient" mode="login" />} />
              <Route path="/patient/register" element={<RoleAuth roleKey="patient" mode="register" />} />
              <Route path="/hospital/login" element={<RoleAuth roleKey="hospital" mode="login" />} />
              <Route path="/hospital/register" element={<RoleAuth roleKey="hospital" mode="register" />} />
              <Route path="/bloodbank/login" element={<RoleAuth roleKey="bloodbank" mode="login" />} />
              <Route path="/bloodbank/register" element={<RoleAuth roleKey="bloodbank" mode="register" />} />

              <Route path="/dashboard" element={<ProtectedRoute roles={['admin']}><DashboardOverview /></ProtectedRoute>} />
              <Route path="/patient/dashboard" element={<ProtectedRoute roles={['patient']}><PatientDashboard /></ProtectedRoute>} />
              <Route path="/hospital/dashboard" element={<ProtectedRoute roles={['hospital']}><HospitalDashboard /></ProtectedRoute>} />
              <Route path="/bloodbank/dashboard" element={<ProtectedRoute roles={['bloodbank']}><BloodBankDashboard /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageTransition>
        </div>
      </div>
    </AuthProvider>
  );
}
