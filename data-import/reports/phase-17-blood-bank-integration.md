# Phase 17 — Blood Bank Portal Backend Integration (Report)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Implemented (frontend integration for Blood Bank portal with real APIs for authenticated users; preview remains mock). Frontend build and backend tests verified.

---

## 1) Scope and constraints honored

- **No UI redesign:** Existing BloodBridge design, Nocturne theme, logo, and navigation preserved.
- **Preview mode mock-only:** Blood Bank dashboard uses `mockService`/mock state when `isPreview` is true. Real API calls are used only for non-preview authenticated sessions. Preview session behavior unchanged from Phase 15C.
- **Real auth/BCrypt/role authorization unchanged:** No changes to Spring Security, BCrypt, or role rules. Backend enforces authorization on protected endpoints (existing behavior).
- **No C backend / no architecture switch:** Spring Boot + MySQL only.
- **No destructive DB/schema changes, no record deletions:** No migrations or data deletion performed.
- **No invented API endpoints:** Used existing controllers/services (`/api/blood-banks/me/*`, `/api/blood-requests/*`, `/api/inventory/*`, `/api/notifications*`, `/api/inventory/transactions`).
- **Local dev login separation preserved:** Preview is dev-only; real login flow unchanged.

---

## 2) Backend APIs inspected (existing)

- **BloodBankController** (`/api/blood-banks`): `GET /me`, `PATCH /me`, `GET /me/requests` (paged), `GET /me/requests/available`, `GET /me/requests/fulfilled`, `POST /me/requests/{id}/accept`.
- **BloodRequestController** (`/api/blood-requests`): list/get, `PATCH /{id}/status` (status + reason), `POST /{id}/assign`, `POST /{id}/approve`, `POST /{id}/reject?reason=...`, `POST /{id}/cancel`, `POST /{id}/fulfill`.
- **InventoryController** (`/api/inventory`): `POST /` (create), `PATCH /{id}/adjust`, `PATCH /{id}/expire`, `GET /me` (paged), `GET /shared`, `GET /transactions` (paged), donations endpoints (not used in this phase UI changes).
- **NotificationController** (`/api/notifications`): list, unread count, mark read/all (used in dashboards where integrated).

Server-side authorization remains as implemented in services/controllers (role checks).

---

## 3) Frontend changes (implemented)

### `src/services/api.js`
- Adjusted `fetchBloodBankMyRequests` to include pagination query params.
- Added: `updateBloodRequestStatus`, `approveBloodRequest`, `rejectBloodRequest`, `assignBloodRequest`, `fetchInventoryTransactions`.

### `src/pages/BloodBankDashboard.jsx`
- Real mode fetches on mount (non-preview): blood bank incoming requests (`/me/requests`), my inventory (`/inventory/me`), notifications, inventory transactions.
- Overview stats use real data when signed in (counts from real lists). History tab shows real inventory transactions for non-preview; preview keeps mock audit logs.
- Passes `realMode`, real data, and refresh callbacks to `RequestQueue` and `InventoryManager`.
- Notifications panel receives real notifications in non-preview.

### `src/components/roles/RequestQueue.jsx`
- Supports `realMode` + `realRequests` + `onRefresh`.
- Real mode maps `BloodRequestDto` fields to table view (requester/patient name, location, units/priority/status/timestamps). Contact and requisition file columns are hidden/omitted in real mode (not present in current DTO).
- Actions (real mode): **Approve** calls `POST /api/blood-requests/{id}/approve`; **Reject** calls `POST /api/blood-requests/{id}/reject?reason=...` (modal reason). Buttons disabled for terminal statuses where sensible.
- Preview continues to use existing mock queue/approve/reject flows.

### `src/components/roles/InventoryManager.jsx`
- Supports `realMode` + `realInventory` + `onRefresh`.
- Real mode lists come from `GET /api/inventory/me` mapped to UI fields (`batchNumber` → batch id, etc.).
- **Add stock (real):** calls `POST /api/inventory` with `bloodGroup, component, batchNumber, units, collectionDate, expiryDate`.
- **Adjust (real):** “Edit/Adjust” opens a modal for `unitsDelta`, `reason`, optional `expiryDate`; calls `PATCH /api/inventory/{id}/adjust`. Mock-style direct edits are not applied to real API.
- **Release/Issue (real):** not mapped to backend endpoints in this phase; UI shows informational messages (reserved/release/issue workflows remain limited in real mode).
- Preview keeps mock add/edit/release/issue behavior.

---

## 4) What works (verified)

- Frontend production build: **SUCCESS** (`npm run build`).
- Backend test suite: **52 tests, 0 failures, 0 errors, 0 skipped, BUILD SUCCESS** (`cd blood-donation; .\mvnw.cmd test`).
- Code paths implemented for Blood Bank real-mode reads (requests, inventory, notifications, transactions) and writes (approve/reject request, create inventory, adjust inventory) using existing backend APIs.

---

## 5) Remaining limitations

- **Blood Bank request actions beyond approve/reject:** `accept` (`/me/requests/{id}/accept`), assign/status flows beyond approve/reject, and fulfill/cancel are not fully exposed in the Blood Bank UI in this phase (buttons/flows not added). `updateBloodRequestStatus` helper exists but is not used in the refactored queue.
- **Inventory release/issue/reservation workflows:** No direct backend endpoints used for mock-style release/issue actions; real-mode shows guidance messages. Full reservation lifecycle may require additional backend/API alignment.
- **Missing fields in real DTOs:** Request contact info (phone/email) and requisition file links are not returned by `BloodRequestDto` in current backend; UI omits them for real mode. Inventory transaction “history” panel in `InventoryManager` still shows mock-style per-item history array; real history is shown in the dashboard “Audit / Transaction history” tab from `/api/inventory/transactions`.
- **No backend tests added in this phase:** Existing backend tests still pass; no new tests were added for authorization/inventory/request operations (would require test harness/security setup). This is a gap vs the stated goal.
- **Browser/E2E not run here:** Manual verification recommended against a running backend + MySQL with a real blood bank account.

---

## 6) Files changed (Phase 17)

- `src/services/api.js`
- `src/pages/BloodBankDashboard.jsx`
- `src/components/roles/RequestQueue.jsx`
- `src/components/roles/InventoryManager.jsx`

**Unchanged (by design):** Backend source files, preview mock behavior, other dashboards’ core logic except prior phases, DB/schema.

---

## 7) Test results

- **Frontend:** `npm run build` — SUCCESS.
- **Backend:** `.\mvnw.cmd test` (in `blood-donation`) — **52 passed, 0 failed, 0 skipped**, BUILD SUCCESS.

---

## 8) Run instructions (local)

### Backend
```powershell
cd blood-donation
.\mvnw.cmd spring-boot:run
```
Ensure MySQL and `application.properties`/env vars are configured.

### Frontend
```powershell
npm install
npm run dev
```
- **Preview (dev):** use Developer Preview on login → Blood Bank preview uses mock data.
- **Real:** sign in as an approved blood bank account → Blood Bank dashboard uses real APIs (requests, inventory, notifications, transactions) where integrated.

---

## 9) Recommended next steps

1. Add UI actions for blood bank **accept**, **assign** (if applicable), and clarify **fulfill/cancel** flows against real backend rules.
2. Map inventory **release/issue** to real endpoints if/when available, or document supported operations clearly.
3. Add backend integration tests for blood bank–scoped inventory/request operations and authorization (e.g. forbidden cross-bank access).
4. Consider extending `BloodRequestDto`/API to include safe contact/requisition metadata if required by UI (backend change, out of scope here).