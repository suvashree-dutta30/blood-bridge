import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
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
import Directory from './pages/Directory';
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

export default function App() {
  const location = useLocation();

  return (
    <AuthProvider>
      <div className="app-shell">
        <GlobalDroplets />
        <div className="app-content" key={location.pathname}>
          <PageTransition>
            <Routes location={location}>
              <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
              <Route path="/login" element={<Login />} />
              <Route path="/password-help" element={<PasswordHelp />} />
              <Route path="/register" element={<Register />} />
              <Route path="/map" element={<NetworkMap />} />
              <Route path="/directory" element={<Directory />} />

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
