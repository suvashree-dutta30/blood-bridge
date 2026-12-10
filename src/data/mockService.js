import { useSyncExternalStore } from 'react';
import {
  BLOOD_BANKS,
  BLOOD_REQUESTS,
  DONORS,
  EXPIRING_STOCK,
  INVENTORY,
  INSTITUTION_APPROVALS,
  NETWORK_HOSPITALS,
  NOTIFICATIONS,
  PATIENTS,
  PRIORITY_ORDER,
  RESERVATIONS,
} from './mockData';

const STORAGE_KEY = 'bloodbridge_mock_state_v1';

function seedState() {
  return {
    patients: PATIENTS,
    hospitals: NETWORK_HOSPITALS,
    bloodBanks: BLOOD_BANKS,
    inventory: INVENTORY,
    donors: DONORS,
    bloodRequests: BLOOD_REQUESTS,
    reservations: RESERVATIONS,
    notifications: NOTIFICATIONS,
    institutionApprovals: INSTITUTION_APPROVALS,
    payments: [],
    auditLogs: [],
  };
}

function normalizeState(value) {
  return { ...seedState(), ...(value && typeof value === 'object' ? value : {}) };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch {
    // Fall back to seed state when storage is unavailable or corrupted.
  }
  return seedState();
}

let state = normalizeState(loadState());
const listeners = new Set();

function emit() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Keep in-memory state when storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

function setState(next) {
  const resolved = typeof next === 'function' ? next(state) : next;
  state = normalizeState(resolved);
  emit();
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useMockState() {
  return useSyncExternalStore(subscribe, getSnapshot);
}

let idCounter = 100;
function nextId(prefix) {
  return `${prefix}-${Date.now()}-${idCounter++}`;
}

function nowIso() {
  return new Date().toISOString();
}

function isExpired(item) {
  if (!item.expiryDate) return false;
  return new Date(item.expiryDate).getTime() < Date.now();
}

function isEligible(item) {
  return item.availableUnits > 0 && !isExpired(item) && !['issued', 'expired', 'cancelled'].includes(item.status);
}

function haversineKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((v) => !Number.isFinite(Number(v)))) return null;
  const toRad = (value) => (value * Math.PI) / 180;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLon = toRad(Number(lon2) - Number(lon1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) * Math.cos(toRad(Number(lat2))) * Math.sin(dLon / 2) ** 2;
  return Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function audit(action, detail, actor) {
  return { id: nextId('log'), action, detail, actor, at: nowIso() };
}

export function getRequestQueue(requests = []) {
  const rank = (p) => {
    const value = String(p || '').toLowerCase();
    const index = PRIORITY_ORDER.indexOf(value);
    return index === -1 ? PRIORITY_ORDER.length : index;
  };
  return [...requests]
    .filter((request) => ['pending', 'in review'].includes(request.status))
    .sort((a, b) => rank(a.priority) - rank(b.priority) || new Date(a.createdAt) - new Date(b.createdAt))
    .map((request, index) => ({ ...request, queuePosition: index + 1 }));
}

export function getSharedInventory(currentState = state) {
  return currentState.inventory.map((item) => {
    const bank = currentState.bloodBanks.find((b) => b.id === item.bankId || b.id === item.source);
    return {
      ...item,
      bankName: bank?.name || 'Unassigned blood bank',
      bankType: bank?.type || 'unknown',
      bankCity: bank?.city || '—',
      status: isExpired(item) ? 'expired' : item.status,
    };
  });
}

export function recommendBanks(request, currentState = state) {
  if (!request) return [];
  const matching = currentState.inventory.filter(
    (item) =>
      isEligible(item) &&
      item.bloodGroup === request.bloodGroup &&
      item.component === request.component &&
      item.availableUnits >= (request.unitsNeeded || 1)
  );
  const grouped = new Map();
  matching.forEach((item) => {
    const bank = currentState.bloodBanks.find((b) => b.id === item.bankId || b.id === item.source);
    if (!bank) return;
    const entry = grouped.get(bank.id) || {
      bank,
      availableUnits: 0,
      expiryDate: item.expiryDate,
      updatedAt: item.updatedAt,
    };
    entry.availableUnits += item.availableUnits;
    if (new Date(item.expiryDate) < new Date(entry.expiryDate)) entry.expiryDate = item.expiryDate;
    grouped.set(bank.id, entry);
  });
  return [...grouped.values()]
    .map((entry) => ({
      ...entry,
      distanceKm: haversineKm(request.lat, request.lon, entry.bank.lat, entry.bank.lon),
    }))
    .sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity))
    .slice(0, 2);
}

function pushNotificationInternal(message, audience, ownerId) {
  return {
    id: nextId('ntf'),
    audience,
    ownerId: ownerId || null,
    message,
    createdAt: nowIso(),
    read: false,
  };
}

export const mockActions = {
  // Legacy action retained for existing admin views.
  createBloodRequest(input) {
    const request = {
      id: nextId('req'),
      hospitalId: input.hospitalId,
      patientId: input.patientId,
      patientName: input.patientName || 'Patient',
      name: input.patientName || 'Patient',
      type: input.type || 'hospital',
      ownerId: input.ownerId || input.hospitalId || input.patientId || 'network-user',
      bloodGroup: input.bloodGroup,
      component: input.component,
      unitsNeeded: input.unitsNeeded,
      unitsReserved: 0,
      requiredDateTime: input.requiredDateTime || input.requiredDate || null,
      priority: input.priority || input.urgency || 'scheduled requirement',
      urgency: input.urgency || 'medium',
      status: 'pending',
      requestedBy: input.requestedBy || 'network-user',
      email: input.email || '',
      phone: input.phone || '',
      location: input.location || '',
      requisition: input.requisition || null,
      createdAt: nowIso(),
    };
    setState((prev) => ({ ...prev, bloodRequests: [request, ...prev.bloodRequests] }));
    return request;
  },

  // Rich patient/hospital request creation.
  createRequest(input) {
    const request = {
      id: nextId('req'),
      type: input.type || 'patient',
      ownerId: input.ownerId || input.email || 'requester',
      name: input.fullName || input.hospitalName || input.name || 'Requester',
      patientName: input.fullName || input.name || input.hospitalName || 'Requester',
      age: input.age || null,
      phone: input.phone || '',
      email: input.email || '',
      bloodGroup: input.bloodGroup,
      component: input.component,
      unitsNeeded: Number(input.quantity) || 1,
      unitsReserved: 0,
      currentLocation: input.currentLocation || '',
      location: input.currentLocation || input.hospitalLocation || '',
      lat: input.lat,
      lon: input.lon,
      preferredHospital: input.preferredHospital || '',
      hospitalName: input.hospitalName || input.preferredHospital || '',
      hospitalRegistration: input.hospitalRegistration || '',
      contactPerson: input.contactPerson || '',
      requiredDateTime: input.requiredDateTime || null,
      priority: input.priority || 'scheduled requirement',
      urgency: input.urgency || input.priority || 'medium',
      additionalInfo: input.additionalInfo || '',
      requisition: input.requisition || null,
      status: 'pending',
      bankId: null,
      requestedBy: input.contactPerson || input.fullName || input.hospitalName || 'Requester',
      createdAt: nowIso(),
    };
    setState((prev) => ({
      ...prev,
      bloodRequests: [request, ...prev.bloodRequests],
      notifications: [
        pushNotificationInternal(
          `Request ${request.id} submitted and added to the blood bank review queue.`,
          request.type,
          request.ownerId
        ),
        ...prev.notifications,
      ],
      auditLogs: [audit('request_created', `${request.id} submitted by ${request.name}.`, request.ownerId), ...prev.auditLogs],
    }));
    return request;
  },

  updateBloodRequestStatus(requestId, status, extra = {}) {
    setState((prev) => ({
      ...prev,
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === requestId ? { ...r, status, ...extra } : r
      ),
    }));
  },

  reserveBlood({ requestId, inventoryId, units }) {
    const inventory = state.inventory.find((i) => i.id === inventoryId);
    const request = state.bloodRequests.find((r) => r.id === requestId);
    if (!inventory || !request || inventory.availableUnits < units) return null;

    const reservation = {
      id: nextId('res'),
      requestId,
      inventoryId,
      bankId: inventory.bankId || inventory.source,
      units,
      status: 'reserved',
      reservedAt: nowIso(),
    };

    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.id === inventoryId
          ? {
              ...i,
              availableUnits: Math.max(0, i.availableUnits - units),
              reservedUnits: (i.reservedUnits || 0) + units,
              units: Math.max(0, i.units - units),
              status: 'reserved',
              updatedAt: nowIso(),
            }
          : i
      ),
      reservations: [reservation, ...prev.reservations],
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === requestId
          ? { ...r, unitsReserved: (r.unitsReserved || 0) + units, status: 'reserved', bankId: inventory.bankId || inventory.source }
          : r
      ),
    }));
    return reservation;
  },

  approveRequest(requestId, bankId, reviewer) {
    const request = state.bloodRequests.find((r) => r.id === requestId);
    if (!request) return { ok: false, error: 'Request not found.' };
    if (!['pending', 'in review'].includes(request.status)) return { ok: false, error: 'Request is not awaiting approval.' };

    const eligible = state.inventory
      .filter(
        (item) =>
          (item.bankId || item.source) === bankId &&
          isEligible(item) &&
          item.bloodGroup === request.bloodGroup &&
          item.component === request.component
      )
      .sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));

    const needed = request.unitsNeeded || 1;
    const available = eligible.reduce((sum, item) => sum + item.availableUnits, 0);
    if (available < needed) {
      const suggestions = recommendBanks(request, state);
      const message = suggestions.length
        ? `Request ${request.id}: eligible stock is insufficient here. Nearest confirmed alternative: ${suggestions[0].bank.name}, ${suggestions[0].bank.city}, ${suggestions[0].distanceKm ?? '?'} km, ${suggestions[0].bank.contact}.`
        : `Request ${request.id}: no matching confirmed stock was found. The request needs further coordination.`;
      setState((prev) => ({
        ...prev,
        notifications: [pushNotificationInternal(message, request.type, request.ownerId), ...prev.notifications],
        auditLogs: [audit('stock_unavailable', `${request.id} could not be fulfilled from ${bankId}.`, reviewer), ...prev.auditLogs],
      }));
      return { ok: false, error: 'Insufficient eligible stock.', suggestions };
    }

    const allocations = [];
    let remaining = needed;
    eligible.forEach((item) => {
      if (remaining <= 0) return;
      const units = Math.min(remaining, item.availableUnits);
      allocations.push({ inventoryId: item.id, units });
      remaining -= units;
    });

    const reservations = allocations.map(({ inventoryId, units }) => ({
      id: nextId('res'),
      requestId,
      inventoryId,
      bankId,
      units,
      status: 'reserved',
      reservedBy: reviewer,
      reservedAt: nowIso(),
    }));

    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((item) => {
        const allocation = allocations.find((a) => a.inventoryId === item.id);
        if (!allocation) return item;
        return {
          ...item,
          availableUnits: item.availableUnits - allocation.units,
          reservedUnits: (item.reservedUnits || 0) + allocation.units,
          units: Math.max(0, item.units - allocation.units),
          status: 'reserved',
          updatedAt: nowIso(),
        };
      }),
      reservations: [...reservations, ...prev.reservations],
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === requestId
          ? { ...r, status: 'approved', bankId, unitsReserved: needed, approvedAt: nowIso(), approvedBy: reviewer }
          : r
      ),
      notifications: [
        pushNotificationInternal(
          `Request ${request.id} approved. ${needed} units of ${request.bloodGroup} ${request.component} reserved.`,
          request.type,
          request.ownerId
        ),
        ...prev.notifications,
      ],
      auditLogs: [audit('request_approved', `${request.id} approved; ${needed} units reserved at ${bankId}.`, reviewer), ...prev.auditLogs],
    }));

    return { ok: true, reservations };
  },

  rejectRequest(requestId, bankId, reason, reviewer) {
    const request = state.bloodRequests.find((r) => r.id === requestId);
    if (!request) return { ok: false, error: 'Request not found.' };
    setState((prev) => ({
      ...prev,
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === requestId ? { ...r, status: 'rejected', rejectionReason: reason || 'Not specified', bankId, rejectedAt: nowIso() } : r
      ),
      notifications: [
        pushNotificationInternal(
          `Request ${request.id} was rejected. Reason: ${reason || 'Not specified'}.`,
          request.type,
          request.ownerId
        ),
        ...prev.notifications,
      ],
      auditLogs: [audit('request_rejected', `${request.id} rejected: ${reason || 'Not specified'}.`, reviewer), ...prev.auditLogs],
    }));
    return { ok: true };
  },

  releaseReservation(reservationId, bankId) {
    const reservation = state.reservations.find((r) => r.id === reservationId);
    if (!reservation) return null;
    if (bankId && reservation.bankId && reservation.bankId !== bankId) return null;
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.id === reservation.inventoryId
          ? {
              ...i,
              availableUnits: (i.availableUnits || 0) + reservation.units,
              reservedUnits: Math.max(0, (i.reservedUnits || 0) - reservation.units),
              units: i.units + reservation.units,
              status: 'available',
              updatedAt: nowIso(),
            }
          : i
      ),
      reservations: prev.reservations.map((r) => (r.id === reservationId ? { ...r, status: 'released' } : r)),
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === reservation.requestId
          ? { ...r, unitsReserved: Math.max(0, (r.unitsReserved || 0) - reservation.units), status: 'pending', bankId: null }
          : r
      ),
      auditLogs: [audit('reservation_released', `${reservationId} released ${reservation.units} units.`, bankId || 'system'), ...prev.auditLogs],
    }));
    return reservation;
  },

  issueReservation(reservationId, bankId) {
    const reservation = state.reservations.find((r) => r.id === reservationId);
    if (!reservation) return null;
    if (bankId && reservation.bankId && reservation.bankId !== bankId) return null;
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.id === reservation.inventoryId
          ? {
              ...i,
              totalUnits: Math.max(0, (i.totalUnits || i.units) - reservation.units),
              units: Math.max(0, i.units - reservation.units),
              reservedUnits: Math.max(0, (i.reservedUnits || 0) - reservation.units),
              status: 'issued',
              updatedAt: nowIso(),
            }
          : i
      ),
      reservations: prev.reservations.map((r) => (r.id === reservationId ? { ...r, status: 'issued' } : r)),
      bloodRequests: prev.bloodRequests.map((r) =>
        r.id === reservation.requestId ? { ...r, status: 'issued' } : r
      ),
      auditLogs: [audit('blood_issued', `${reservationId} issued ${reservation.units} units.`, bankId || 'system'), ...prev.auditLogs],
    }));
    return reservation;
  },

  addInventoryItem(input, bankId) {
    if (bankId && input.bankId && input.bankId !== bankId) return null;
    const total = Number(input.totalUnits ?? input.units ?? 0);
    const item = {
      id: nextId('inv'),
      batchId: input.batchId || nextId('batch'),
      bankId: input.bankId || bankId,
      source: input.bankId || bankId,
      bloodGroup: input.bloodGroup,
      component: input.component,
      totalUnits: total,
      units: total,
      availableUnits: total,
      reservedUnits: 0,
      collectionDate: input.collectionDate || nowIso(),
      expiryDate: input.expiryDate,
      status: 'available',
      updatedAt: nowIso(),
      history: [audit('created', `${input.batchId || 'Batch'} recorded with ${total} units.`, bankId || input.bankId)],
    };
    setState((prev) => ({ ...prev, inventory: [item, ...prev.inventory] }));
    return item;
  },

  updateInventoryItem(inventoryId, patch, bankId) {
    const target = state.inventory.find((i) => i.id === inventoryId);
    if (!target) return null;
    if (bankId && (target.bankId || target.source) !== bankId) return null;
    setState((prev) => ({
      ...prev,
      inventory: prev.inventory.map((i) =>
        i.id === inventoryId
          ? {
              ...i,
              ...patch,
              availableUnits:
                patch.availableUnits !== undefined
                  ? Number(patch.availableUnits)
                  : i.availableUnits,
              updatedAt: nowIso(),
              history: [audit('updated', `Inventory ${i.batchId || i.id} updated.`, bankId || 'system'), ...(i.history || [])],
            }
          : i
      ),
    }));
    return true;
  },

  markExpired(inventoryId, bankId) {
    return mockActions.updateInventoryItem(inventoryId, { status: 'expired', availableUnits: 0 }, bankId);
  },

  recordPayment(input) {
    const payment = {
      id: nextId('pay'),
      requestId: input.requestId,
      bankId: input.bankId,
      amount: Number(input.amount) || 0,
      status: 'sandbox',
      method: 'Google Pay / UPI (sandbox placeholder)',
      transactionId: input.transactionId || nextId('txn'),
      paidAt: nowIso(),
      note: 'Backend verification not connected. No real payment was processed.',
    };
    setState((prev) => ({ ...prev, payments: [payment, ...prev.payments] }));
    return payment;
  },

  setInstitutionApproval(approvalId, status, note) {
    setState((prev) => ({
      ...prev,
      institutionApprovals: prev.institutionApprovals.map((a) =>
        a.id === approvalId ? { ...a, status, note: note || a.note, reviewedAt: nowIso() } : a
      ),
    }));
  },

  pushNotification(message, audience, ownerId) {
    const notification = pushNotificationInternal(message, audience, ownerId);
    setState((prev) => ({ ...prev, notifications: [notification, ...prev.notifications] }));
    return notification;
  },
};

export default mockActions;
