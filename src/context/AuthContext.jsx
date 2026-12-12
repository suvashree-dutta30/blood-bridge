import React, { createContext, useContext, useState } from 'react';
import { API_BASE_URL } from '../services/api';
import {
  STORAGE_KEY,
  HOME_BY_ROLE,
  roleKeyFromBackendRole,
  normalizeAuthSession,
  buildDemoUser,
} from './authSession';

export { HOME_BY_ROLE, roleKeyFromBackendRole, normalizeAuthSession };

const AuthContext = createContext(null);

function clearStoredSession() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored) return null;
      const normalized = normalizeAuthSession(JSON.parse(stored));
      if (!normalized) {
        clearStoredSession();
        return null;
      }
      return normalized;
    } catch {
      clearStoredSession();
      return null;
    }
  });

  // Optional deep link used for local rendering checks: ?previewRole=<id>.
  // It creates the same isolated sample session as the login buttons and
  // never a real token. Disabled together with sample access.
  const [previewSession, setPreviewSession] = useState(() => {
    if (import.meta.env.VITE_DEMO_MODE === 'false') return null;
    try {
      const roleId = new URLSearchParams(window.location.search).get('previewRole');
      return roleId ? buildDemoUser(roleId, `preview-${roleId}@preview.local`) : null;
    } catch {
      return null;
    }
  });

  // Isolated demo access (mock-only). Enabled by default, including on the
  // deployed site; set VITE_DEMO_MODE=false to remove it. It never creates a
  // real token and never touches the database.
  const isDevPreviewEnabled = import.meta.env.VITE_DEMO_MODE !== 'false';

  const login = (userData) => {
    const next = normalizeAuthSession(userData);
    if (!next) {
      throw new Error('Invalid authentication response.');
    }
    setPreviewSession(null);
    setUser(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Session stays in memory when storage is unavailable.
    }
    return next;
  };

  const logout = () => {
    const token = user?.accessToken;
    setPreviewSession(null);
    setUser(null);
    clearStoredSession();
    if (token && API_BASE_URL) {
      fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // Ignore network/revocation errors — local logout already completed.
      });
    }
  };

  const startPreviewSession = (roleId, email) => {
    if (!isDevPreviewEnabled) return null;
    const previewUser = buildDemoUser(roleId, email);
    if (!previewUser) return null;
    // Demo sessions never keep a real session or token around.
    setUser(null);
    clearStoredSession();
    setPreviewSession(previewUser);
    return previewUser;
  };

  const exitPreviewSession = () => {
    setPreviewSession(null);
  };

  const currentUser = previewSession || user;
  const isPreview = Boolean(previewSession);

  return (
    <AuthContext.Provider
      value={{
        user: currentUser,
        realUser: user,
        previewSession,
        isPreview,
        isDevPreviewEnabled,
        login,
        logout,
        startPreviewSession,
        exitPreviewSession,
        homeByRole: HOME_BY_ROLE,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
