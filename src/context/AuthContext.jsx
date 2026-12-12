import React, { createContext, useContext, useState } from 'react';
import { API_BASE_URL } from '../services/api';
import {
  STORAGE_KEY,
  HOME_BY_ROLE,
  roleKeyFromBackendRole,
  normalizeAuthSession,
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

function buildPreviewUser(roleKey) {
  if (roleKey === 'admin') {
    return {
      isPreview: true,
      roleKey: 'admin',
      role: 'ADMIN',
      roleLabel: 'Administrator (Preview)',
      name: 'Preview Admin',
      fullName: 'Preview Admin',
      institutionName: 'BloodBridge Network (Preview)',
      email: 'preview-admin@local.dev',
      ownerId: 'preview-admin',
      bankId: null,
    };
  }
  if (roleKey === 'patient') {
    return {
      isPreview: true,
      roleKey: 'patient',
      role: 'PATIENT',
      roleLabel: 'Patient (Preview)',
      name: 'Preview Patient',
      fullName: 'Preview Patient',
      institutionName: 'Preview Patient',
      email: 'preview-patient@local.dev',
      ownerId: 'preview-patient',
      bankId: null,
    };
  }
  if (roleKey === 'hospital') {
    return {
      isPreview: true,
      roleKey: 'hospital',
      role: 'HOSPITAL',
      roleLabel: 'Hospital (Preview)',
      name: 'Preview Hospital User',
      fullName: 'Preview Hospital User',
      institutionName: 'Preview General Hospital',
      email: 'preview-hospital@local.dev',
      ownerId: 'preview-hospital',
      bankId: 'H001',
      lat: 19.076,
      lon: 72.8777,
    };
  }
  if (roleKey === 'bloodbank') {
    return {
      isPreview: true,
      roleKey: 'bloodbank',
      role: 'GOVERNMENT_BLOOD_BANK',
      roleLabel: 'Government Blood Bank (Preview)',
      name: 'Preview Blood Bank User',
      fullName: 'Preview Blood Bank User',
      institutionName: 'Preview National Blood Bank',
      email: 'preview-bloodbank@local.dev',
      ownerId: 'BB001',
      bankId: 'BB001',
      bankType: 'government',
    };
  }
  return null;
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

  const [previewSession, setPreviewSession] = useState(null);

  const isDevPreviewEnabled = Boolean(import.meta.env.DEV);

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

  const startPreviewSession = (roleKey) => {
    if (!isDevPreviewEnabled) return null;
    const previewUser = buildPreviewUser(roleKey);
    if (!previewUser) return null;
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
