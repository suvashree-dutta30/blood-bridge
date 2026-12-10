import React, { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'bloodbridge_user';

function normalizeRole(user) {
  if (!user) return null;
  const roleLabel = String(user.role || user.roleLabel || '').toLowerCase();
  let roleKey = user.roleKey;
  if (!roleKey) {
    if (roleLabel.includes('admin')) roleKey = 'admin';
    else if (roleLabel.includes('hospital')) roleKey = 'hospital';
    else if (roleLabel.includes('blood')) roleKey = 'bloodbank';
    else if (roleLabel.includes('patient')) roleKey = 'patient';
    else roleKey = 'patient';
  }
  return { ...user, roleKey };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? normalizeRole(JSON.parse(stored)) : null;
    } catch {
      return null;
    }
  });

  const login = (userData) => {
    const next = normalizeRole(userData);
    setUser(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Session stays in memory when storage is unavailable.
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage failures.
    }
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
