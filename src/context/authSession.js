/**
 * Pure authentication session helpers (no React dependency).
 * Keeps the frontend login/session contract in one place.
 */

export const STORAGE_KEY = 'bloodbridge_user';

export const HOME_BY_ROLE = {
  admin: '/dashboard',
  patient: '/patient/dashboard',
  hospital: '/hospital/dashboard',
  bloodbank: '/bloodbank/dashboard',
};

export function roleKeyFromBackendRole(role) {
  const value = String(role || '').trim().toUpperCase();
  if (value === 'ADMIN') return 'admin';
  if (value === 'HOSPITAL') return 'hospital';
  if (value === 'PATIENT') return 'patient';
  if (
    value === 'GOVERNMENT_BLOOD_BANK'
    || value === 'PRIVATE_BLOOD_BANK'
    || value === 'BLOOD_BANK'
    || value === 'BLOODBANK'
  ) {
    return 'bloodbank';
  }
  return null;
}

function roleLabelFromKey(roleKey, backendRole) {
  if (roleKey === 'admin') return 'Administrator';
  if (roleKey === 'hospital') return 'Hospital';
  if (roleKey === 'bloodbank') {
    return String(backendRole || '').toUpperCase() === 'GOVERNMENT_BLOOD_BANK'
      ? 'Government Blood Bank'
      : 'Blood Bank';
  }
  if (roleKey === 'patient') return 'Patient';
  return 'User';
}

function bankTypeFromRole(role) {
  const value = String(role || '').toUpperCase();
  if (value === 'GOVERNMENT_BLOOD_BANK') return 'government';
  if (value === 'PRIVATE_BLOOD_BANK') return 'private';
  return undefined;
}

function isRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Normalizes either:
 * - backend login response: { accessToken, tokenType, expiresInSeconds, user: {...} }
 * - an already-normalized session object
 * Returns null when required auth fields are missing/invalid.
 */
export function normalizeAuthSession(input) {
  if (!isRecord(input)) return null;

  const nestedUser = isRecord(input.user) ? input.user : null;
  const source = nestedUser ? { ...nestedUser, ...input, user: nestedUser } : input;

  const accessToken = typeof source.accessToken === 'string' ? source.accessToken : null;
  if (!accessToken) return null;

  const backendRole = source.role ?? nestedUser?.role ?? null;
  const roleKey = roleKeyFromBackendRole(backendRole) || roleKeyFromBackendRole(source.roleKey) || source.roleKey || null;
  if (!roleKey || !HOME_BY_ROLE[roleKey]) return null;

  const fullName = source.fullName ?? nestedUser?.fullName ?? source.name ?? '';
  const institutionName = source.institutionName || fullName || source.email || nestedUser?.email || 'BloodBridge User';
  const id = source.id ?? nestedUser?.id ?? null;
  const linkedEntityId = source.linkedEntityId ?? nestedUser?.linkedEntityId ?? null;

  return {
    ...source,
    accessToken,
    tokenType: source.tokenType || 'Bearer',
    expiresInSeconds: Number.isFinite(Number(source.expiresInSeconds)) ? Number(source.expiresInSeconds) : null,
    id,
    email: source.email ?? nestedUser?.email ?? '',
    fullName,
    name: source.name || fullName,
    phone: source.phone ?? nestedUser?.phone ?? '',
    role: backendRole || roleKey,
    roleKey,
    roleLabel: roleLabelFromKey(roleKey, backendRole),
    accountStatus: source.accountStatus ?? nestedUser?.accountStatus ?? null,
    linkedEntityId,
    institutionName,
    ownerId: source.ownerId ?? linkedEntityId ?? id ?? null,
    bankId: source.bankId ?? (roleKey === 'bloodbank' ? linkedEntityId ?? id ?? null : source.bankId),
    bankType: source.bankType ?? bankTypeFromRole(backendRole),
    user: nestedUser || source.user || null,
  };
}

export function isPendingApprovalMessage(message) {
  const detail = String(message || '').toLowerCase();
  return detail.includes('not active yet') || detail.includes('not approved yet');
}

/**
 * Role choices for the isolated DEMO login. Demo sessions never call the
 * backend and never hold a real access token.
 */
export const DEMO_ROLES = [
  { id: 'admin', label: 'Admin', roleKey: 'admin', backendRole: 'admin', dashboard: '/dashboard' },
  { id: 'patient', label: 'Patient', roleKey: 'patient', backendRole: 'patient', dashboard: '/patient/dashboard' },
  { id: 'hospital', label: 'Hospital', roleKey: 'hospital', backendRole: 'hospital', dashboard: '/hospital/dashboard' },
  { id: 'govbank', label: 'Government Blood Bank', roleKey: 'bloodbank', backendRole: 'government_blood_bank', dashboard: '/bloodbank/dashboard' },
  { id: 'privatebank', label: 'Private Blood Bank', roleKey: 'bloodbank', backendRole: 'private_blood_bank', dashboard: '/bloodbank/dashboard' },
];

export function demoRoleById(id) {
  return DEMO_ROLES.find((role) => role.id === id) || null;
}

/**
 * Builds a clearly labelled demo session for a role. It intentionally has NO
 * accessToken (so api.js can never authenticate with it) and is never written
 * to localStorage as a real session.
 */
export function buildDemoUser(roleId, email) {
  const role = demoRoleById(roleId);
  if (!role) return null;

  const safeEmail = (email || '').trim() || `demo-${role.id}@demo.local`;
  const common = {
    isPreview: true,
    isDemo: true,
    demoRoleId: role.id,
    roleKey: role.roleKey,
    email: safeEmail,
    accountStatus: 'DEMO',
  };

  if (role.roleKey === 'admin') {
    return { ...common, role: 'ADMIN', roleLabel: 'Administrator (Demo)', name: 'Demo Admin', fullName: 'Demo Admin',
      institutionName: 'BloodBridge Network (Demo)', ownerId: 'demo-admin', bankId: null };
  }
  if (role.roleKey === 'patient') {
    return { ...common, role: 'PATIENT', roleLabel: 'Patient (Demo)', name: 'Demo Patient', fullName: 'Demo Patient',
      institutionName: 'Demo Patient', ownerId: 'demo-patient', bankId: null };
  }
  if (role.roleKey === 'hospital') {
    return { ...common, role: 'HOSPITAL', roleLabel: 'Hospital (Demo)', name: 'Demo Hospital User',
      fullName: 'Demo Hospital User', institutionName: 'Demo General Hospital', ownerId: 'demo-hospital',
      bankId: 'H001', lat: 19.076, lon: 72.8777 };
  }
  const isPrivate = role.id === 'privatebank';
  return {
    ...common,
    role: isPrivate ? 'PRIVATE_BLOOD_BANK' : 'GOVERNMENT_BLOOD_BANK',
    roleLabel: isPrivate ? 'Private Blood Bank (Demo)' : 'Government Blood Bank (Demo)',
    name: 'Demo Blood Bank User',
    fullName: 'Demo Blood Bank User',
    institutionName: isPrivate ? 'Demo Private Blood Bank' : 'Demo Government Blood Bank',
    ownerId: isPrivate ? 'BB-DEMO-PRIVATE' : 'BB-DEMO-GOV',
    bankId: isPrivate ? 'BB-DEMO-PRIVATE' : 'BB-DEMO-GOV',
    bankType: isPrivate ? 'private' : 'government',
  };
}
