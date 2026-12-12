# Phase 19 — Admin Portal Backend Integration (Report)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Implemented (admin content pages wired to real APIs for non-preview authenticated admins where feasible; preview remains mock). Frontend build verified; backend test suite run (see §5).

---

## 1) Scope and constraints honored

- **Inspected first:** Phase 16–18 reports, backend controllers/services (Hospitals/BloodBanks/Inventory/BloodRequests/AdminRegistrations), and admin frontend pages (`Hospitals.jsx`, `BloodBanks.jsx`, `Inventory.jsx`, `Requests.jsx`, `Donors.jsx`, `Reports.jsx`, `ExpiryMonitoring.jsx`, `DashboardOverview.jsx`, `Approvals.jsx`).
- **No UI redesign:** Existing BloodBridge theme, layout, logo, navigation preserved.
- **Preview mock-only:** Admin tabs continue to use mock data when `isPreview` is true (via `AuthContext` preview session). Real API calls only for non-preview authenticated users.
- **Real auth/BCrypt/roles unchanged:** No backend security weakening.
- **No C backend / no architecture switch.**
- **No destructive DB/schema changes, no record deletions, no unverified imports.**
- **No invented frontend-only API endpoints:** Used existing endpoints (`/api/hospitals`, `/api/blood-banks`, `/api/inventory/shared`, `/api/blood-requests`, `/api/admin/registrations/*`, `ReportsContent` already used `inventory/shared`).

---

## 2) Backend APIs used (existing)

- `GET /api/hospitals` (paged) — admin/hospital listing
- `GET /api/blood-banks` (paged)
- `GET /api/inventory/shared` (paged/filtered) — shared inventory view
- `GET /api/blood-requests` (paged/list) — admin/staff listing (as allowed by backend)
- `GET /api/admin/registrations/pending`, `PATCH /api/admin/registrations/hospitals/{id}`, `PATCH /api/admin/registrations/blood-banks/{id}` (already integrated)

No new backend endpoints were added in this phase.

---

## 3) Frontend changes (implemented)

### `src/pages/Hospitals.jsx` (`HospitalsContent`)
- **Real mode (non-preview):** fetches hospitals and blood banks counts via API (`fetchHospitals`, `fetchBloodBanks`) with loading/error states.
- Displays real hospital fields where available (`registrationNumber`/`code`, `city`, `beds`, `contactPhone`/contact, `contactEmail`/email, `verificationStatus`). Search filters client-side over loaded results.
- **Add Hospital** UI shown only in preview (demo-only modal); real mode does not offer creating hospitals from this screen.

### `src/pages/BloodBanks.jsx` (`BloodBanksContent`)
- **Real mode:** fetches blood banks and computes available units from shared inventory API. Shows real blood bank list with loading/error.
- **Incoming requests section:** in preview shows mock pending requests with mock actions; in real mode shows guidance to use the **Requests & Reservations** tab / blood bank portals (to avoid unsafe mock-driven actions).

### `src/pages/Inventory.jsx` (`InventoryContent`)
- **Real mode:** fetches shared inventory (`fetchSharedInventory`) with group filter support; client-side status filtering; displays read-oriented table (no Add/Update actions). Loading/error states shown.
- **Preview:** retains mock add/update behavior.

### `src/pages/Requests.jsx` (`RequestsContent`)
- **Real mode:** fetches all requests via `fetchAllBloodRequests` with loading/error; table shows mapped fields (`patientName`, requester type, `requiredUnits`/`reservedUnits`, `priority`, `requestDate`/`requiredAt`). Create/review actions hidden (preview-only demo preserved).
- Stats adapted to real status values.

### `src/pages/Donors.jsx` (`DonorsContent`)
- **Real mode:** explicitly states donor listing is not connected to a backend API; no mock donor records shown as real (avoids presenting fake data). Preview shows mock donor table/stats.
- **Backend note:** no admin/global donor list endpoint used/available in inspected APIs; feature marked unavailable.

### `src/pages/ExpiryMonitoring.jsx` (`ExpiryMonitoringContent`)
- **Real mode:** fetches shared inventory and highlights expired/critical or items expiring within ~30 days (client-side computation from `expiryDate`/`status`), with loading/error.
- **Preview:** continues using mock inventory filtering.

### `src/pages/Reports.jsx` (`ReportsContent`)
- Already fetches shared inventory from backend for “Units by Blood Group” (kept as-is). Minor display behavior unchanged functionally.

### `src/pages/DashboardOverview.jsx`
- **Real mode (overview):** fetches hospitals/blood banks totals (via paged responses) and sums available units from shared inventory for overview stats; shows “—”/loading states where appropriate.
- Donors stat shows “—” in real mode with explanation (no backend API). Recent requests and expiring-soon cards direct admins to the respective tabs in real mode; preview keeps mock snippets.

### `src/pages/Approvals.jsx`
- **Unchanged.** Continues to use real `GET /api/admin/registrations/pending` and PATCH review endpoints (verified as existing integration).

---

## 4) Security notes

- Admin-only operations remain enforced by the backend (existing role checks). Frontend changes only affect data display and hide non-functional demo actions in real mode; no client-side bypass was added.
- Preview sessions remain dev-only and mock-only (no real DB mutations performed through preview flows).

---

## 5) Verification

### Frontend
- `npm run build` — **SUCCESS** (Vite build completed; chunk-size warning only).

### Backend
- Command run: `cd blood-donation; .\mvnw.cmd test`
- **Result:** **Tests run: 52, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS** (finished 2026-12-12T12:58:56+05:30, ~20.7s). No backend Java changes in Phase 19.

---

## 6) Files changed (Phase 19)

- `src/pages/Hospitals.jsx`
- `src/pages/BloodBanks.jsx`
- `src/pages/Inventory.jsx`
- `src/pages/Requests.jsx`
- `src/pages/Donors.jsx`
- `src/pages/ExpiryMonitoring.jsx`
- `src/pages/DashboardOverview.jsx`
- `src/pages/Reports.jsx` — no functional changes in this phase (reviewed)
- `src/pages/Approvals.jsx` — unchanged (reviewed)

**Unchanged by design:** Backend source, preview mock datasets beyond usage patterns, non-admin portals beyond prior phases.

---

## 7) Remaining mock-driven / unavailable items (honest)

- **Donors:** No backend donor-list API integrated; real admin view shows an unavailable message (no mock data presented as real).
- **Admin mutations on hospitals/blood banks/inventory from these tabs:** Not implemented against backend in this phase (read-oriented / preview demos only where noted). Approvals remain the supported review flow.
- **Requests:** Real list is read-only in admin view; approve/reject/assign flows remain primarily in blood bank/hospital workflows per backend rules (not re-implemented as admin bulk actions here).
- **Dashboard “Recent Blood Requests” / “Expiring Soon” previews:** In real mode replaced by links/guidance to dedicated tabs (not duplicated API fetching in this pass).

---

## 8) Run instructions (local)

### Backend
```powershell
cd blood-donation
.\mvnw.cmd spring-boot:run
```
Configure MySQL and env vars per `blood-donation/src/main/resources/application.properties`.

### Frontend
```powershell
npm install
npm run dev
```
- **Preview (dev):** Developer Preview → Admin shows mock data where implemented.
- **Real admin:** sign in as ADMIN → admin dashboard tabs use real APIs where integrated (Hospitals, Blood Banks, Inventory shared view, Requests list, Reports shared inventory, Expiry Monitoring from shared inventory, Approvals real). Donors marked unavailable if no API.

---

## 9) Recommended next steps

1. Add backend endpoints (if desired) for admin donor directory and wire UI, or document policy.
2. Add admin-safe actions for hospital/blood bank management only if backend supports them (with tests and role checks).
3. Optionally add paged/filter controls to admin Requests and Inventory tabs using existing query params.
4. Add targeted backend tests for admin listing endpoints’ authorization if not already covered.