# Phase 16 — Four-Portal Backend Integration (Report)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Partial integration implemented (core reads + key patient/hospital flows wired to Spring Boot/MySQL for authenticated real users; preview/dev-preview remains mock). Build/tests verified.

---

## 1) Scope and constraints honored

- **Kept design/theme/logo/navigation:** No UI redesign; existing Nocturne theme, layouts, and navigation preserved.
- **Development login / preview mode:** “Developer Preview (local only)” remains available only in Vite dev (`import.meta.env.DEV`) via `AuthContext.startPreviewSession` (Phase 15C). Preview does **not** use real JWTs for API calls in practice (preview clears/stores no real token session) and is intended for mock exploration only. **No production change** enables preview.
- **Real auth/BCrypt/roles/approvals intact:** Real login still uses backend `/api/auth/login` with BCrypt and role/approval rules unchanged. No weakening.
- **No C backend / no architecture switch:** Spring Boot + MySQL only.
- **No unverified data import, no destructive DB/schema changes:** No migrations/imports performed.
- **No changes to existing user passwords/roles/DB records** by this phase beyond normal app behavior (none performed).

---

## 2) What was implemented (high level)

### Frontend API layer (`src/services/api.js`)
Extended with helpers for:
- Hospitals/blood banks listing (paged responses)
- Hospital/Blood Bank/Patient profile reads/updates (endpoints exist in backend; wired where useful)
- Blood requests: my requests, create (generic/hospital endpoints), hospital/blood-bank scoped endpoints
- Inventory: shared inventory fetch, my inventory, create/adjust/expire (helpers added; not all used in UI yet)
- Notifications: list, unread count, mark read/all (helpers added)
- Admin: pending registrations + review (hospital/blood bank) — **already partially used** by `Approvals.jsx`; helpers added for consistency

### Preview vs real behavior
- For **preview users** (`isPreview === true`): existing mock data flows remain (via `mockService` / mock state) to avoid breaking dev preview and to prevent accidental real mutations through preview UI.
- For **real authenticated users**: components/pages fetch from backend APIs with loading/error/empty states where integrated.

### Patient portal (`src/pages/PatientDashboard.jsx`, `src/components/roles/*`)
- Overview stats derived from real `GET /api/blood-requests/me` (paged) when not preview.
- **New Blood Request** (`RequestForm`): in preview uses mock; in real mode submits via `POST /api/blood-requests` (or hospital path not used here) mapping form fields to `BloodRequestCreateRequest` (bloodGroup, component, requiredUnits, priority, requiredAt, location, lat/lon when mappable, patientName, notes). Requisition file upload is **not** sent to backend (no matching API) — user is informed in notes/UX limitations.
- **My Requests** (`MyRequests.jsx`): supports real mode (accepts real paged data + loading/error). Displays key fields from `BloodRequestDto` shape.
- **Shared Availability** (`SharedInventoryTable.jsx`): fetches `GET /api/inventory/shared` for real users (with basic filters); preview keeps mock behavior.
- **Notifications** (`NotificationsPanel.jsx`): supports real notifications array passed from parent (real users fetch via `GET /api/notifications` in dashboard); preview uses mock.

### Hospital portal (`src/pages/HospitalDashboard.jsx`)
- Real mode fetches: `GET /api/hospitals/me/requests` for “Our Requests”, `GET /api/notifications` for notifications (overview/notifications tabs), `GET /api/blood-banks` (paged) for banks directory list.
- **New Requisition** uses `RequestForm` with `createHospitalRequest` in real mode.
- `MyRequests` and `SharedInventoryTable` used in real mode where applicable; banks tab shows server bank list (basic fields). Distances/availability enrichment vs mock is simplified in real mode (documented limitation).

### Blood bank portal (`src/pages/BloodBankDashboard.jsx`)
- **Not fully migrated** to real API for queue/inventory mutations (see §4). Preview continues to use mock flows. Real authenticated users will still see mock-driven UI behavior in many subcomponents today unless further refactored — this is a known gap documented below.

### Admin portal
- **Approvals** (`src/pages/Approvals.jsx`): already integrated to real APIs (`/api/admin/registrations/pending`, PATCH review). Unchanged functionally.
- **DashboardOverview** stats and other admin content tabs (Hospitals/BloodBanks/Inventory/Requests/Donors/Reports/Expiry) still largely use **mock data** in the current implementation (see §4). The “Manage hospitals/blood banks / monitor inventory/requests / reports” goals are only partially met via existing real endpoints available but not fully wired into all admin screens.

---

## 3) Files changed (this phase)

- `src/services/api.js` — added API helpers (requests, inventory, notifications, profiles, admin helpers, etc.).
- `src/components/roles/MyRequests.jsx` — supports real/paged API data + loading/error display.
- `src/components/roles/RequestForm.jsx` — real API submit for non-preview (`createBloodRequest` / `createHospitalRequest`), preview unchanged; requisition file not uploaded to backend (noted).
- `src/components/roles/SharedInventoryTable.jsx` — real fetch from `GET /api/inventory/shared` for non-preview; preview uses mock.
- `src/components/roles/NotificationsPanel.jsx` — supports real notifications prop for non-preview.
- `src/pages/PatientDashboard.jsx` — fetches real requests/notifications for non-preview; preview unchanged.
- `src/pages/HospitalDashboard.jsx` — fetches real requests/notifications/banks list for non-preview; preview unchanged.

**Not changed (intentionally / deferred):** `BloodBankDashboard.jsx` deep mutation flows, `RequestQueue.jsx`, `InventoryManager.jsx` (still mock-oriented), admin subpages `Hospitals.jsx`, `BloodBanks.jsx`, `Inventory.jsx`, `Requests.jsx` (admin content) beyond existing Approvals behavior, backend code (no changes required for this frontend integration pass).

---

## 4) Remaining limitations (honest)

- **Requisition documents:** Frontend still collects a file in the UI, but there is **no backend persistence of that file** in the integrated request creation flow in this phase. Notes are appended to `notes` field where possible. Full document upload integration would require aligning with `DocumentController`/upload APIs and backend request fields.
- **Blood Bank portal mutations:** Incoming request queue actions (approve/reject/assign flows) and inventory management (add/edit/adjust/expire/release/issue) in `RequestQueue.jsx` / `InventoryManager.jsx` still rely on **mock** logic and local state patterns. Real endpoints exist (e.g. blood bank accept, inventory CRUD, request status changes) but require mapping UI flows and permissions carefully.
- **Admin screens beyond Approvals:** Hospitals/BloodBanks/Inventory/Requests/Donors/Reports/Expiry admin tabs remain largely **mock-driven**. Some data can be read via existing APIs (e.g. list hospitals/blood banks, list requests, shared inventory), but full wiring (filters, actions, stats) was not completed in this phase.
- **Notifications:** Real notifications are fetched/displayed in patient/hospital dashboards where integrated; marking read/unread actions in the shared panel are not fully wired to real APIs in all places.
- **Data shape differences:** Backend enums/field names (e.g. `requiredAt`, `requiredUnits`, `RequestPriority` labels) are mapped best-effort in integrated components; some mock-only fields (coords precision, ownerId semantics) differ from real user/session identity.
- **Preview safety:** Preview remains mock-only by design; real API mutation paths are only used for non-preview authenticated sessions. No guarantee is made that every legacy mock component cannot be reached accidentally — developers should prefer preview for UI-only exploration.
- **Browser/E2E verification:** Not performed in this environment beyond builds; manual smoke testing recommended against a running backend + MySQL.

---

## 5) Tests and build results

- **Frontend:** `npm run build` — **SUCCESS** (Vite production build completed).
- **Backend:** `cd blood-donation; .\mvnw.cmd test` — **Tests run: 52, Failures: 0, Errors: 0, Skipped: 0, BUILD SUCCESS**.

No new automated tests were added in this phase (existing suite unchanged/passing).

---

## 6) Exact run instructions (local development)

### Prerequisites
- Node.js + npm
- Java (per `blood-donation/pom.xml` / Maven wrapper)
- MySQL running and configured per `blood-donation/src/main/resources/application.properties` (env vars as applicable: `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, etc.)

### Backend
```powershell
cd blood-donation
.\mvnw.cmd spring-boot:run
```
(Ensure DB is reachable; seed behavior per `app.seed.*` properties if used.)

### Frontend
```powershell
npm install
npm run dev
```
Open the Vite URL (typically `http://localhost:5173`).

### Preview (dev only)
- On the login page in dev mode, use **Developer Preview** buttons to open dashboards with mock data (no real API dependency for preview flows). Production builds do not show preview UI.

### Real login
- Use registered/approved accounts via the normal login flow. Roles gate dashboards as before (Admin/Patient/Hospital/Blood Bank).

---

## 7) Recommended next steps (to reach full Phase 16 intent)

1. **Blood Bank portal:** Refactor `RequestQueue` and `InventoryManager` to call real endpoints (`/api/blood-banks/me/requests*`, accept/assign/status endpoints, `/api/inventory/*`) with loading/error states and permission checks; keep preview on mocks.
2. **Admin dashboards:** Wire `Hospitals.jsx`, `BloodBanks.jsx`, `Inventory.jsx`, `Requests.jsx` to real APIs (`/api/hospitals`, `/api/blood-banks`, `/api/inventory/shared` or admin-appropriate views, `/api/blood-requests`) replacing mock lists/stats progressively.
3. **Notifications:** Add mark-read endpoints usage in UI where appropriate.
4. **Documents:** Integrate requisition file upload with backend document APIs and link to requests if supported.
5. **Tests:** Add focused frontend tests for API error/loading states and backend integration tests for any new controller/service paths touched (none added in this phase).

---

## 8) Summary checklist (from user request)

- Admin: approvals integrated to real API; other admin management/reporting screens still partially mock — **partially done**.
- Patient: browse via shared inventory (real when signed in), submit requests (real when signed in, mapped fields), view my requests/notifications (real when signed in) — **done for core flows with noted limitations**.
- Hospital: profile endpoints available in API layer; dashboard uses real requests/notifications/banks list in places — **partially done** (profile UI editing not fully wired in this pass).
- Blood Bank: APIs exist; UI mutations still mock-heavy — **not fully done** (documented).
- No mock reliance for **preview**? Preview still uses mocks by design; real users use APIs where integrated. **Hybrid as implemented**.
- Tests/build: backend 52/52 pass, frontend build success.