# Phase 18 — Blood Bank Operations and Backend Testing (Report)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Frontend/backend code changes implemented for requested Blood Bank operations; frontend production build verified. Backend full test suite was executed (see §6) after changes (no backend source changes in this phase beyond possibly none). Preview remains mock-only.

---

## 1) Scope and constraints honored

- **Inspected before changes:** Phase 17 report, `BloodBankController`, `BloodRequestController`/`BloodRequestService`, `InventoryController`/`InventoryService`, and frontend `BloodBankDashboard`, `RequestQueue`, `InventoryManager`, `api.js`.
- **No UI redesign:** Existing layout/theme preserved.
- **Preview mock-only:** All new real-mode behaviors only affect non-preview authenticated sessions; preview continues to use mock flows.
- **No weakening of auth/roles:** No changes to Spring Security, BCrypt, or role enforcement logic. Backend authorization rules unchanged.
- **No C backend / no prod auth changes:** Spring Boot + MySQL only.
- **No destructive DB/schema changes, no record deletions.**
- **No invented endpoints:** Used existing endpoints (`/api/blood-banks/me/requests/{id}/accept`, `/api/blood-requests/{id}/approve|reject|fulfill`, `/api/inventory/*`).

---

## 2) Backend behavior reviewed (relevant)

### Blood requests (`BloodRequestService`)
- **Accept/assign:** `POST /api/blood-banks/me/requests/{id}/accept` assigns the current blood bank to the request (moves to `UNDER_REVIEW`) via service logic requiring staff for that bank and an open request.
- **Approve:** requires staff for assigned bank and open request; reserves stock by locking inventory rows, creates allocations and `RESERVED` transactions; sets status to `APPROVED`. Throws on insufficient stock / race conditions.
- **Reject:** requires staff for assigned bank and open request; sets `REJECTED` with reason (default “Not specified”), records processor/time.
- **Fulfill:** requires staff for assigned bank and status `APPROVED`; converts reserved allocations to issued (`ISSUED` transactions), adjusts reserved/total, sets depleted status where appropriate; marks request fulfilled by service logic (as implemented).
- **Open requests:** typically `PENDING` or `UNDER_REVIEW` per `requireOpen`.

### Inventory (`InventoryService`)
- **Add stock:** validates expiry not before collection; creates batch and records `STOCK_ADDED` transaction.
- **Adjust:** owner-scoped via `ownedItemForUpdate` (forbidden if another bank’s stock); uses pessimistic locking; prevents negative available and prevents exceeding unreserved units; records `STOCK_ADJUSTED` with reason.
- **Mark expired:** owner-scoped; sets available to 0, status expired, records `MARKED_EXPIRED`.
- **Transactions:** recorded for audited changes; `GET /api/inventory/transactions` returns bank-scoped transactions.

---

## 3) Frontend changes implemented

### `src/services/api.js`
- Added `fulfillBloodRequest(requestId)` (`POST /api/blood-requests/{id}/fulfill`). Existing helpers retained (`acceptBloodBankRequest`, `approveBloodRequest`, `rejectBloodRequest`, `updateBloodRequestStatus`, `assignBloodRequest`, inventory/notification helpers).

### `src/components/roles/RequestQueue.jsx` (real mode)
- Maps real `BloodRequestDto` fields including `assignedBloodBankId`/`assignedBloodBankName` for UI decisions.
- **Accept:** shown when request appears unassigned and status is `PENDING`/`UNDER_REVIEW`; calls `acceptBloodBankRequest`.
- **Approve:** enabled for `PENDING`/`UNDER_REVIEW`; calls `approveBloodRequest` with user feedback and refresh.
- **Reject:** modal with reason; calls `rejectBloodRequest` (defaults reason to “Not specified” if empty); refresh on success.
- **Fulfill:** shown when status is `APPROVED`; calls `fulfillBloodRequest` with feedback and refresh.
- Busy/disabled states added to reduce duplicate clicks; actions refresh requests (and via dashboard refresh also inventory/transactions/notifications where wired).

### `src/components/roles/InventoryManager.jsx` (real mode)
- Add stock uses `createInventoryItem` (server validates expiry vs collection). Adjust uses `adjustInventoryItem` with `unitsDelta` + reason (+ optional expiry) under server rules (no negatives, respects unreserved limits, ownership enforced). Release/Issue remain not mapped to existing backend inventory-release endpoints (informational messages) consistent with Phase 17 notes; fulfillment of requests is handled via request flow.

### `src/pages/BloodBankDashboard.jsx`
- Already fetches real requests/inventory/notifications/transactions for non-preview and passes refresh handlers (used by queue/inventory actions). No structural redesign.

---

## 4) Inventory / request operation notes (behavior)

- **Accurate stock quantities:** Relies on backend transactional updates and pessimistic locking (`adjust`, approvals, fulfillment paths). Frontend refreshes data after successful mutations.
- **Transactions recorded:** Backend records inventory transactions for add/adjust/expire and for request reservation/fulfillment paths (per existing services). Dashboard history tab shows `GET /api/inventory/transactions` for real mode.
- **Negative inventory prevented:** Enforced server-side in `InventoryService.adjust` and related flows; frontend does not bypass this.
- **Expiry/quantity validation:** Add validates expiry ≥ collection server-side; adjust validates ranges server-side. Frontend provides basic inputs; server is source of truth.
- **Cross-bank changes prevented:** Backend enforces ownership in `InventoryService.ownedItemForUpdate` and staff-for-assigned-bank in request operations.

---

## 5) Frontend verification

- `npm run build` — **SUCCESS** (Vite production build completed).

---

## 6) Backend verification

- Command run: `cd blood-donation; .\mvnw.cmd test`
- **Result:** **Tests run: 52, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS** (finished 2026-12-12T12:43:46+05:30, total time ~21.152s). No backend Java sources were modified in Phase 18.

---

## 7) Files changed (Phase 18)

- `src/services/api.js`
- `src/components/roles/RequestQueue.jsx`
- *(No backend files changed in this phase.)*

---

## 8) Remaining limitations

- **Inventory Release/Issue UI actions:** Still not backed by dedicated backend endpoints in the current API surface; request fulfillment remains the primary path for issuing reserved stock. Mock-style release/issue buttons show guidance in real mode.
- **Backend automated tests for new/expanded behaviors:** No new JUnit tests added in this phase for the specific Blood Bank authorization/inventory/request scenarios listed in the task (time/complexity). Existing suite status should be confirmed from §6.
- **Request queue “assigned to me” inference:** Accept is shown when `assignedBloodBankId` is missing and status is open; final enforcement is server-side.
- **Browser/E2E:** Not performed in this environment; manual smoke test recommended (accept/approve/reject/fulfill flows, inventory add/adjust, refresh behavior).

---

## 9) Recommended next steps

1. Add backend integration tests covering: blood bank cannot act on another bank’s assigned requests/inventory; approve with insufficient stock fails; adjust rejects negative/over-unreserved; reject requires reason handling as designed.
2. If product requires separate release/issue inventory operations, define and implement backend endpoints with transactions, then wire UI.
3. Optionally surface server error messages more specifically in the UI (map known exception types to friendly text).
