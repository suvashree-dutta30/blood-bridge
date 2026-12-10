export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const BLOOD_COMPONENTS = [
  'Whole Blood',
  'Packed Red Blood Cells (PRBC)',
  'Fresh Frozen Plasma (FFP)',
  'Platelets (RDP/SDP)',
  'Cryoprecipitate',
];

export const ROLE_LABELS = {
  patient: 'Patient Portal',
  hospital: 'Hospital Mediator Portal',
  bloodbank: 'Blood Bank Portal',
  admin: 'Central Network Admin',
};

export function formatDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function daysUntilExpiry(expiryIso) {
  if (!expiryIso) return 999;
  const now = new Date('2026-12-09T00:00:00');
  const exp = new Date(expiryIso);
  return Math.ceil((exp - now) / (1000 * 60 * 60 * 24));
}

export function haversineDistance(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((value) => !Number.isFinite(Number(value)))) return '—';
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) * Math.cos(toRad(Number(lat2))) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function getStatusVariant(status = '') {
  const normalized = status.toLowerCase();
  if (
    ['approved', 'available', 'confirmed', 'completed', 'active', 'fulfilled', 'verified'].includes(
      normalized
    )
  ) {
    return 'success';
  }
  if (
    ['pending', 'pending approval', 'expiring soon', 'reserved', 'in transit', 'medium'].includes(
      normalized
    )
  ) {
    return 'warning';
  }
  if (
    ['rejected', 'cancelled', 'expired', 'critical', 'high', 'suspended', 'duplicate warning'].includes(
      normalized
    )
  ) {
    return 'danger';
  }
  if (['allocated', 'processing', 'coordinated', 'low'].includes(normalized)) {
    return 'info';
  }
  return 'neutral';
}
