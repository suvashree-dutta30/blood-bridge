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
