/**
 * Reusable frontend API service for BloodBridge.
 *
 * Reads the stored access token from the existing AuthContext localStorage
 * key ('bloodbridge_user') and attaches it as a Bearer header on every request.
 * Never logs or exposes tokens/passwords/secrets.
 */

const STORAGE_KEY = 'bloodbridge_user';
// Production must never fall back to localhost. In a production build without
// VITE_API_BASE_URL the base is empty (same origin) and request() fails with a
// clear configuration error instead of silently calling a developer machine.
const CONFIGURED_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const API_BASE_URL = CONFIGURED_API_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080' : '');

export function isApiConfigured() {
  return Boolean(API_BASE_URL);
}

export function apiConfigurationError() {
  return new Error('Backend API URL is not configured for this deployment. Set VITE_API_BASE_URL.');
}

function getStoredUser() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch {
    // Ignore parse errors — no stored session.
  }
  return null;
}

export function getToken() {
  const user = getStoredUser();
  if (user && user.accessToken) {
    return user.accessToken;
  }
  return null;
}

export function getStoredUserInfo() {
  return getStoredUser();
}

async function request(path, options = {}) {
  if (!API_BASE_URL) throw apiConfigurationError();
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  // Surface 401 so callers can show login prompt / fallback to demo data.
  if (response.status === 401) {
    const err = new Error('Unauthorized');
    err.status = 401;
    throw err;
  }

  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      message = body.message || body.error || message;
    } catch {
      // Keep the status-based message when the body is empty or not JSON.
    }
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

/** Fetch hospitals (handles Spring Boot Page response). */
export async function fetchHospitals(page = 0, size = 100) {
  const data = await request(`/api/hospitals?page=${page}&size=${size}`);
  return data;
}

/** Fetch blood banks (handles Spring Boot Page response). */
export async function fetchBloodBanks(page = 0, size = 100) {
  const data = await request(`/api/blood-banks?page=${page}&size=${size}`);
  return data;
}

export async function fetchMyHospitalProfile() {
  return request('/api/hospitals/me');
}

export async function updateMyHospitalProfile(payload) {
  return request('/api/hospitals/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyBloodBankProfile() {
  return request('/api/blood-banks/me');
}

export async function updateMyBloodBankProfile(payload) {
  return request('/api/blood-banks/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchMyPatientProfile() {
  return request('/api/patients/me');
}

export async function updateMyPatientProfile(payload) {
  return request('/api/patients/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// Blood requests
export async function fetchMyBloodRequests(page = 0, size = 20) {
  return request(`/api/blood-requests/me?page=${page}&size=${size}`);
}

export async function fetchAllBloodRequests(page = 0, size = 50) {
  return request(`/api/blood-requests?page=${page}&size=${size}`);
}

export async function createBloodRequest(payload) {
  return request('/api/blood-requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchHospitalMyRequests(page = 0, size = 20) {
  return request(`/api/hospitals/me/requests?page=${page}&size=${size}`);
}

export async function createHospitalRequest(payload) {
  return request('/api/hospitals/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchBloodBankMyRequests(page = 0, size = 20) {
  return request(`/api/blood-banks/me/requests?page=${page}&size=${size}`);
}

export async function fetchBloodBankAvailableRequests(page = 0, size = 20) {
  return request(`/api/blood-banks/me/requests/available?page=${page}&size=${size}`);
}

export async function acceptBloodBankRequest(requestId) {
  return request(`/api/blood-banks/me/requests/${requestId}/accept`, { method: 'POST' });
}

export async function updateBloodRequestStatus(requestId, status, reason) {
  return request(`/api/blood-requests/${requestId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status, reason: reason || undefined }),
  });
}

export async function approveBloodRequest(requestId) {
  return request(`/api/blood-requests/${requestId}/approve`, { method: 'POST' });
}

export async function rejectBloodRequest(requestId, reason) {
  const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
  return request(`/api/blood-requests/${requestId}/reject${qs}`, { method: 'POST' });
}

export async function fulfillBloodRequest(requestId) {
  return request(`/api/blood-requests/${requestId}/fulfill`, { method: 'POST' });
}

export async function assignBloodRequest(requestId, bloodBankId) {
  return request(`/api/blood-requests/${requestId}/assign`, {
    method: 'POST',
    body: JSON.stringify({ bloodBankId }),
  });
}

// Inventory
/** Public liveness probe. */
export async function fetchHealth() {
  return request('/api/health');
}

/** Public aggregate availability: total units + per-blood-group totals only. */
export async function fetchPublicAvailability() {
  return request('/api/inventory/public-availability');
}

/** Public directory summary: verified/pending counts per type + district coverage. */
export async function fetchFacilitySummary() {
  return request('/api/facilities/summary');
}

/** Public directory records (APPROVED and PENDING, status-labelled) with filters. */
export async function fetchFacilityDirectory(params = {}) {
  const qs = new URLSearchParams();
  if (params.page != null) qs.set('page', String(params.page));
  if (params.size != null) qs.set('size', String(params.size));
  if (params.facilityType) qs.set('facilityType', params.facilityType);
  if (params.status) qs.set('status', params.status);
  if (params.district) qs.set('district', params.district);
  if (params.q) qs.set('q', params.q);
  const q = qs.toString();
  return request(`/api/facilities/directory${q ? `?${q}` : ''}`);
}

export async function fetchSharedInventory(params = {}) {
  const qs = new URLSearchParams();
  if (params.page != null) qs.set('page', String(params.page));
  if (params.size != null) qs.set('size', String(params.size));
  if (params.bloodGroup) qs.set('bloodGroup', params.bloodGroup);
  if (params.component) qs.set('component', params.component);
  if (params.minUnits != null) qs.set('minUnits', String(params.minUnits));
  const q = qs.toString();
  return request(`/api/inventory/shared${q ? `?${q}` : ''}`);
}

export async function fetchMyInventory(page = 0, size = 50) {
  return request(`/api/inventory/me?page=${page}&size=${size}`);
}

export async function createInventoryItem(payload) {
  return request('/api/inventory', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function adjustInventoryItem(id, payload) {
  return request(`/api/inventory/${id}/adjust`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function expireInventoryItem(id, reason) {
  const qs = reason ? `?reason=${encodeURIComponent(reason)}` : '';
  return request(`/api/inventory/${id}/expire${qs}`, { method: 'PATCH' });
}

export async function fetchInventoryTransactions(page = 0, size = 30) {
  return request(`/api/inventory/transactions?page=${page}&size=${size}`);
}

// Passwordless email sign-in (one-time code).
export async function requestLoginCode(email, role) {
  return request('/api/auth/otp/request', {
    method: 'POST',
    body: JSON.stringify({ email, role }),
  });
}

export async function verifyLoginCode(email, role, code) {
  return request('/api/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ email, role, code }),
  });
}

export async function changePassword(currentPassword, newPassword) {
  return request('/api/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Notifications
export async function fetchNotifications(page = 0, size = 20) {
  return request(`/api/notifications?page=${page}&size=${size}`);
}

export async function fetchUnreadNotificationCount() {
  return request('/api/notifications/unread-count');
}

export async function markNotificationRead(id) {
  return request(`/api/notifications/${id}/read`, { method: 'PATCH' });
}

export async function markAllNotificationsRead() {
  return request('/api/notifications/read-all', { method: 'POST' });
}

// Admin
export async function fetchPendingRegistrations() {
  return request('/api/admin/registrations/pending');
}

export async function reviewHospitalRegistration(id, status, note) {
  return request(`/api/admin/registrations/hospitals/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note: note || undefined }),
  });
}

export async function reviewBloodBankRegistration(id, status, note) {
  return request(`/api/admin/registrations/blood-banks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, note: note || undefined }),
  });
}

export { API_BASE_URL, getStoredUser };

