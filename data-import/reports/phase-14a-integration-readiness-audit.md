# Phase 14A — Integration Readiness Audit (Read-Only)

**Date:** 2026-12-12  
**Workspace:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Audit type:** Read-only inspection (no fixes, no DB changes, no runtime migrations/imports)

## Scope & constraints

Inspected as requested:
- Frontend API configuration and all API calls
- Spring Boot controllers vs frontend calls
- Login/registration/authentication/role-based authorization
- Public access to approved hospital and blood-bank directories
- Admin approval/rejection workflows
- Leaflet map integration and facility data
- Dashboard pages still using mock data
- MySQL/Hibernate configuration
- Existing tests/build reports
- Git status / modified / untracked files

**Safety compliance:** No existing files modified/deleted; no DB import/migration/config changes executed; no secrets exposed; C backend not switched to; mock data not treated as real API integration evidence.

## Evidence (key files)

- Frontend: `package.json`, `vite.config.js`, `src/services/api.js`, `src/context/AuthContext.jsx`, `src/App.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/RoleAuth.jsx`, `src/pages/InstitutionalRegistration.jsx`, `src/pages/NetworkMap.jsx`, `src/components/map/FacilityMap.jsx`, dashboard/pages/components under `src/pages/*` and `src/components/roles/*`, `src/data/mockData.js`, `src/data/mockService.js`
- Backend: `blood-donation/pom.xml`, `blood-donation/src/main/resources/application.properties`, `.../config/SecurityConfig.java`, `.../controller/*` (Auth, Hospital, BloodBank, FacilityDirectory, AdminRegistration, Inventory, BloodRequest, etc.), `.../dto/AuthDtos.java`, `.../dto/HospitalDtos.java`, `.../dto/BloodBankDtos.java`, `.../service/AuthService.java`, `.../service/HospitalService.java`, `.../service/BloodBankService.java`, `.../service/FacilityDirectoryService.java`
- Tests: `blood-donation/src/test/java/Blood/Donation/*Tests.java` (6 classes)
- Build artifact evidence: `dist/` exists (frontend). No test execution performed in this audit.

## Executive summary

BloodBridge has a real Spring Boot backend with JWT-like opaque bearer-token auth, role checks, approval-gated institutional registration, and public approved hospital/blood-bank directory endpoints. The React frontend has partial real integration (auth login/register and public directory/map fetches, plus admin approvals and reports tabs calling real APIs). However, most dashboards and operational workflows (patient/hospital/blood-bank requests, inventory management, notifications, payments, donor/request/admin data views) are still driven by local mock data (`mockData.js` / `mockService.js` with localStorage). There are also auth-shape/routing inconsistencies and deployment/config risks (`ddl-auto=update`, seed enabled, dirty workspace). **Overall integration readiness: PARTIAL / NOT READY for deployment without integration completion.**

---

## Findings

### 1) Frontend API configuration and API calls

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Central API base URL + token-aware fetch helper exists | **PASS** | `src/services/api.js` defines `API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'`; reads token from `localStorage` key `bloodbridge_user`; attaches `Authorization: Bearer <token>`; handles 401/!ok. | No secrets exposed. Token is only read from stored session object. |
| Vite dev/proxy/env integration for backend | **PARTIAL** | `vite.config.js` only sets React plugin and ignores `data-import`; no proxy configured. | Works if `VITE_API_BASE_URL`/CORS align; no `.env` evidence inspected. Absolute URL + backend CORS is the current model. |
| Frontend API call coverage is narrow | **FAIL** | Real API calls found only in: `src/services/api.js` (`GET /api/hospitals?size=100`, `GET /api/blood-banks?size=100`), `src/pages/Login.jsx` (`POST /api/auth/login`), `src/pages/RoleAuth.jsx` (`POST /api/auth/login`), `src/pages/InstitutionalRegistration.jsx` (`POST /api/auth/register`), `src/pages/Approvals.jsx` (`GET /api/admin/registrations/pending`, `PATCH /api/admin/registrations/{hospitals|blood-banks}/{id}`), `src/pages/Reports.jsx` (`GET /api/inventory/shared?size=200`). | No frontend calls for blood requests, queue/approve/reject/fulfill, inventory CRUD for bank users, notifications, patient/hospital profile, donations, documents, payments, suggestions, etc., despite backend endpoints existing. |
| Mock service is used as the main data layer | **FAIL** | `src/data/mockService.js` stores state in `localStorage` (`bloodbridge_mock_state_v1`) with seeded mock entities and mutating actions; widespread imports across dashboards/components/pages (see mock-data section). | This is local demo behavior, not backend integration. |

### 2) Spring Boot controllers vs frontend connections

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Auth endpoints exist and are partially connected | **PASS (partial)** | Backend: `AuthController` exposes `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/change-password`. Frontend uses register/login only. | Logout/change-password/me not wired in UI. |
| Public hospital/blood-bank directory endpoints exist and are connected | **PASS** | Backend: `HospitalController` `GET /api/hospitals`, `GET /api/hospitals/{id}`; `BloodBankController` `GET /api/blood-banks`, `GET /api/blood-banks/{id}`. Frontend: `api.js` fetches list endpoints. | DTOs include coordinates/contact fields used by map (`HospitalDtos.HospitalDto`, `BloodBankDtos.BloodBankDto`). |
| Facility directory endpoints exist but not used by frontend | **PARTIAL** | Backend: `FacilityDirectoryController` exposes `/api/facilities` public approved list/get + admin endpoints. Frontend has no `/api/facilities` calls. | Duplicate directory model risk / unused capability. |
| Admin registration review endpoints exist and are connected | **PASS** | Backend: `AdminRegistrationController` `GET /api/admin/registrations/pending`, `PATCH /api/admin/registrations/hospitals/{id}`, `PATCH /api/admin/registrations/blood-banks/{id}`. Frontend `Approvals.jsx` matches these paths/payload (`{status}`). | Runtime not verified in this audit. |
| Inventory shared report endpoint exists and is connected (admin reports) | **PARTIAL** | Backend: `InventoryController` `GET /api/inventory/shared` (auth required under `/api/**`). Frontend `Reports.jsx` calls it with bearer token. | Works only for authenticated users; no UI for other inventory endpoints. |
| Blood request endpoints exist but not connected | **FAIL** | Backend: `BloodRequestController` exposes create/list/get/me/history/queue/claim/suggestions/status/assign/approve/reject/cancel/fulfill. Frontend request flows use `mockActions.createRequest/createBloodRequest/updateBloodRequestStatus/approveRequest/rejectRequest` etc. | Major functional gap. |
| Inventory management endpoints exist but not connected | **FAIL** | Backend: `InventoryController` exposes add/adjust/expire/my/shared/bank/donations/transactions. Frontend inventory UI uses mock state/actions. | No real stock persistence from UI. |
| Hospital/BloodBank profile & bank request-accept endpoints exist but not connected | **FAIL** | Backend: `/api/hospitals/me`, `/api/hospitals/me/requests`, `/api/hospitals/requests`, `/api/hospitals/me/available-inventory`, `/api/blood-banks/me*`, `/api/blood-banks/me/requests/*/accept` etc. No frontend calls. | Role dashboards do not use these real endpoints. |
| Other controllers not connected | **NOT VERIFIED / GAP** | Controllers present: `NotificationController`, `DocumentController`, `DemoPaymentController`, `PatientController`, `UserController`, `FacilityDirectoryImportController`. No frontend API usage found. | Endpoint-level behavior not fully audited beyond presence/routing context. |

### 3) Login, registration, authentication, role-based authorization

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Backend auth implementation is real (not mock) | **PASS** | `AuthService`: BCrypt password hashing (`PasswordEncoder`), duplicate email check, role field validation, patient ACTIVE by default, hospital/blood bank PENDING_APPROVAL + verification PENDING, admin self-registration blocked, opaque random token generated and SHA-256 hashed stored (`AuthToken`), login checks account active and institutional approval, logout revokes tokens. | Good baseline security design for local app. |
| Backend route protection configured | **PASS** | `SecurityConfig`: stateless, CSRF disabled for bearer-token API, CORS configured from property, public POST `/api/auth/register,/login`, public GET approved directories (`/api/hospitals*`, `/api/blood-banks*`, `/api/facilities*`), `/api/auth/**` authenticated, other `/api/**` authenticated; method security enabled. | Token filter/entry point/denied handler wired. |
| Frontend login/register calls real backend | **PASS** | `Login.jsx` and `RoleAuth.jsx` POST `/api/auth/login`; `InstitutionalRegistration.jsx` POST `/api/auth/register` with role-specific payloads. | UI handles 401/403/server error states. |
| Role-based frontend routing guards exist | **PARTIAL** | `App.jsx` `ProtectedRoute` redirects unauthenticated to `/login` and wrong-role users to role home. Routes exist for admin/patient/hospital/bloodbank dashboards and role auth pages. | Only 4 protected dashboard routes + `/map`; many admin pages are not routed directly. |
| **Login response shape mismatch in general Login page** | **FAIL** | `Login.jsx` stores full login response via `login(data)` where backend returns `{accessToken, tokenType, expiresInSeconds, user}` (`AuthService.login` / `AuthDtos.LoginResponse`). `AuthContext.normalizeRole()` reads `user.role`/`user.roleLabel` at top level; when missing it defaults roleKey to `patient`. `RoleAuth.jsx` instead stores `{...data, role: data.user.role, roleLabel, institutionName}`. | This can misclassify non-patient users logging in via `/login` (roleKey becomes patient in context) while navigation is computed separately. High-risk auth/session bug (static evidence). |
| Registration role mapping appears compatible | **PASS (static)** | `InstitutionalRegistration.jsx` sends backend enum roles (`PATIENT`, `HOSPITAL`, `GOVERNMENT_BLOOD_BANK`, `PRIVATE_BLOOD_BANK`) and required fields; backend validates matching ownership/required fields. | Runtime not verified. |
| Session persistence is localStorage-based | **PARTIAL** | `AuthContext` persists normalized user to `localStorage` (`bloodbridge_user`); `api.js` reads token from it. | Acceptable for dev/demo; deployment/security hardening should be reviewed (XSS/token storage). No secret logging observed. |

### 4) Public access to approved hospital and blood-bank directories

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Backend public directory endpoints return approved records only | **PASS** | `SecurityConfig` permits public GET for hospitals/blood-banks/facilities. `HospitalService.list/get` filters `VerificationStatus.APPROVED`; `BloodBankService.list/get` similarly; `FacilityDirectoryService.getApproved` returns approved only. | Good separation from pending/rejected records. |
| Frontend public map uses real backend directory endpoints | **PASS (partial)** | `NetworkMap.jsx` loads `fetchHospitals()` + `fetchBloodBanks()` on mount and renders live facilities only; handles loading/network/empty states and retry. No mock data used in NetworkMap. | "Public" in UX is supported technically because endpoints are public; page copy mentions login in places but data fetch is not gated by login. |
| Map error messaging is misleading vs backend security | **PARTIAL** | `NetworkMap.jsx` shows "Authentication required" on 401. Backend currently permits these GET endpoints publicly (`SecurityConfig`). | If 401 happens, message may be inaccurate; also indicates contract drift/confusion. |
| `/api/facilities` public endpoint not leveraged | **PARTIAL** | Backend supports approved facility directory endpoint; frontend uses hospital/blood-bank endpoints only. | Not a blocker; possible simplification/consistency opportunity. |

### 5) Admin approval and rejection workflows

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Backend admin review workflow exists | **PASS** | `AdminRegistrationController`: admin-only (`currentUser.requireAdmin()`), lists pending hospitals/blood banks, patch review endpoints call `HospitalService.verify`/`BloodBankService.verify`. Services enforce APPROVED/REJECTED only and update linked user account status. | Supports approve/reject semantics. |
| Frontend admin approvals tab wired to backend | **PASS (partial)** | `Approvals.jsx` loads `/api/admin/registrations/pending` with bearer token; sends PATCH review status `APPROVED`/`REJECTED`; displays pending list/status/actions. `DashboardOverview.jsx` exposes "Institution Approvals" tab for admin. | Runtime not verified; error handling is generic. |
| Access control for approvals UI | **PARTIAL** | `App.jsx` protects `/dashboard` for `admin` only. `Approvals.jsx` itself assumes token presence but relies on backend 401/403; no explicit frontend role check inside component. | Acceptable because route is admin-protected; direct component reuse elsewhere would need care. |
| Approval workflow depends on correct admin login/session shape | **FAIL (risk)** | General `Login.jsx` stores raw response shape and normalizes role incorrectly (see auth finding). Admin using `/login` could be misrouted/session-shaped incorrectly. | May block actual admin approval operations despite backend/frontend endpoint alignment. |

### 6) Leaflet map integration and facility data

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Leaflet/react-leaflet map integration present | **PASS (partial)** | `src/components/map/FacilityMap.jsx` uses `MapContainer`, `TileLayer`, `Marker`, `Popup`; OSM tiles + attribution; filters invalid coords; renders hospital/bloodbank markers/popups. `NetworkMap.jsx` provides filters (type/district/search), stats, retry, and maps backend DTOs to facility shape. | Real map component exists (not mock). |
| Map uses backend facility data (not mock) | **PASS** | `NetworkMap.jsx` imports `fetchHospitals/fetchBloodBanks` and maps response fields (`latitude/longitude/contactPhone/contactEmail` etc.) to markers. No mockData import in NetworkMap/FacilityMap. | Good. |
| Leaflet default marker icon compatibility not explicitly handled | **PARTIAL / NOT VERIFIED** | `FacilityMap.jsx` imports `leaflet/dist/leaflet.css` but no marker icon asset fix/import (common Vite/Leaflet issue). | Could result in missing marker icons at runtime; not verified by running app. |
| Coordinate/data quality dependency | **PARTIAL** | `FacilityMap.jsx` drops facilities with invalid/zero lat/lon. `NetworkMap.jsx` shows "No facilities with valid coordinates found" when empty. | Correct defensive UI, but live usefulness depends on backend data having coordinates. |

### 7) Dashboard pages/components still using mock data

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Admin dashboard overview is mock-driven | **FAIL** | `DashboardOverview.jsx` imports `BLOOD_REQUESTS, DONORS, INVENTORY, NETWORK_HOSPITALS, BLOOD_BANKS, EXPIRING_STOCK` from `mockData.js`; computes stats and lists from constants. | Displays mock operational data as dashboard info. |
| Admin subpages mostly mock-driven | **FAIL** | `Hospitals.jsx` uses `NETWORK_HOSPITALS/BLOOD_BANKS` mock constants. `BloodBanks.jsx`, `Inventory.jsx`, `Requests.jsx`, `Donors.jsx`, `ExpiryMonitoring.jsx` use mock state/actions/data (`useMockState`, `mockActions`, `DONORS`, etc.). | No backend CRUD integration for these admin views. |
| Patient/Hospital/Blood bank role dashboards are mock-driven | **FAIL** | `PatientDashboard.jsx`, `HospitalDashboard.jsx`, `BloodBankDashboard.jsx` use `useMockState()` and/or mockActions; actions like request creation/approval/rejection/inventory updates/payments are local mock mutations. | Backend endpoints exist for many of these workflows but UI is not connected. |
| Shared role components are mock-driven | **FAIL** | `RequestForm.jsx`, `MyRequests.jsx`, `SharedInventoryTable.jsx`, `NotificationsPanel.jsx`, `RequestQueue.jsx`, `InventoryManager.jsx`, `PaymentsPanel.jsx`, `BankFinder.jsx` use mockData/mockService. | This propagates mock behavior across portals. |
| Reports page is partially real but still coupled to mock constants | **PARTIAL** | `Reports.jsx` fetches real `/api/inventory/shared` but imports `BLOOD_GROUPS` from `mockData.js` for chart categories. | Data source is backend when available; category list is static/local. |
| Public Home page stats use mock state | **FAIL** | `Home.jsx` imports `useMockState()` and computes stats from mock hospitals/bloodBanks/inventory/bloodRequests. | Public landing numbers are not backend-sourced. |

### 8) MySQL connection / Hibernate schema settings

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| MySQL configured via env vars with local defaults | **PASS (dev)** | `application.properties`: `spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/bloodbridge_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC}`, `username=${DB_USERNAME:root}`, `password=${DB_PASSWORD:}` (empty default), MySQL driver set. | No password hardcoded. |
| Hibernate schema mode is development-oriented | **FAIL (deployment risk)** | `spring.jpa.hibernate.ddl-auto=update` with comment "LOCAL DEVELOPMENT ONLY"; `show-sql=false`, `open-in-view=false`. | For deployment, should move to managed migrations + `validate` (as comment notes). `update` can drift schema unexpectedly. |
| Seed/demo data enabled by default | **FAIL (deployment risk)** | `app.seed.enabled=${APP_SEED_ENABLED:true}` and `app.seed.demo-password=${APP_SEED_DEMO_PASSWORD:...}` (default present in config). | Demo seeding should be disabled/controlled for real environments. (No secret value exposed here beyond acknowledging default exists.) |
| CORS/uploads/import paths use local defaults | **PARTIAL** | CORS defaults to localhost/127.0.0.1 dev origins; uploads dir `./uploads`; import CSV paths point to local `../data-import/...`. | Needs environment-specific config for deployment. |
| DB/runtime not validated in this audit | **NOT VERIFIED** | No DB connection, migration, or app startup executed. | Configuration inspected only. |

### 9) Existing tests and build reports

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Backend automated tests exist | **PASS** | `blood-donation/src/test/java/Blood/Donation/` contains `ApiIntegrationTests.java`, `BloodDonationApplicationTests.java`, `FacilityDirectoryTests.java`, `HospitalDirectoryImportRollbackTests.java`, `HospitalDirectoryImportTests.java`, `UtilityTests.java`. | Test presence confirmed; execution not run. |
| Backend build/test execution status | **NOT VERIFIED** | `pom.xml` configured (Spring Boot 4.2.0, Java 21, surefire/test deps, H2 for tests). Build dir redirected to `${java.io.tmpdir}/bloodbridge-backend/target` due to OneDrive. No test run performed in this audit. | Cannot claim pass/fail without running tests. |
| Frontend build/test scripts | **PARTIAL** | `package.json` scripts: `dev`, `build` (`vite build`), `preview`; no `test` script. `dist/` directory exists. | Frontend production build artifact exists, but freshness/success for current dirty state not verified. |
| Project reports exist (data import / prior phases) | **PASS** | `data-import/reports/` contains multiple prior phase reports (hospital import, directory assessment, verification, phase-13 report, etc.). | Useful history, but not a substitute for current integration test evidence. |

### 10) Git status / modified / untracked files

| Finding | Status | Evidence | Notes |
|---|---|---|---|
| Workspace is dirty (not deployment-clean) | **FAIL** | `git status --short` shows modified: `package-lock.json`, `package.json`, `src/App.jsx`, `src/data/mockData.js`, `src/main.jsx`, `src/pages/Approvals.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/Reports.jsx`, `src/pages/RoleAuth.jsx`, `src/styles/components.css`, `vite.config.js`; untracked: `blood-donation/`, `bloodbridge-c/`, `data-import/`, `src/components/map/`, `src/pages/InstitutionalRegistration.jsx`, `src/pages/NetworkMap.jsx`, `src/services/`. | Major integration work is uncommitted/untracked; risk of inconsistent deployment snapshot. |
| C backend present but should remain untouched | **PARTIAL** | Untracked `bloodbridge-c/` exists. | Per instruction, do not switch to C backend. Deployment planning should target React + Spring Boot + MySQL only. |

---

## Missing frontend-to-backend connections (prioritized)

1. **FAIL** — Patient/Hospital/Blood Bank dashboards use mockService/localStorage instead of real backend request/inventory/notification APIs.
2. **FAIL** — Admin dashboard overview and admin subpages (Hospitals/BloodBanks/Inventory/Requests/Donors/Expiry) use mock data/actions, not backend.
3. **FAIL** — Request creation/queue/approve/reject/fulfill/cancel flows in UI are mock-only despite `BloodRequestController` endpoints.
4. **FAIL** — Inventory add/update/expire/reserve/issue flows in UI are mock-only despite `InventoryController` and bank endpoints.
5. **PARTIAL** — Auth-adjacent flows missing: logout (`/api/auth/logout`), current user refresh (`/api/auth/me`), password change.
6. **PARTIAL** — Reports uses real shared inventory endpoint but has no authenticated admin-specific UX beyond tab embedding; no error differentiation for 401/403.
7. **PARTIAL** — Facility directory `/api/facilities` not used (frontend uses hospital/blood-bank lists directly).

## Missing/unused API capabilities (backend present, frontend absent)

- `AuthController`: logout, me, change-password
- `HospitalController`: `/me`, update profile, `/me/requests`, create request, `/me/available-inventory`, verification endpoint (admin)
- `BloodBankController`: `/me`, update profile, request lists, accept request, verification endpoint
- `BloodRequestController`: full request lifecycle + queue + suggestions
- `InventoryController`: stock CRUD/adjust/expire, donations, transactions, bank stock, my stock
- `NotificationController`, `DocumentController`, `DemoPaymentController`, `PatientController`, `UserController`, `FacilityDirectoryController` (all/most unused by frontend)

## Authentication and authorization issues

- **FAIL (high):** General login page stores raw login response in `AuthContext`, but `AuthContext.normalizeRole()` expects top-level role fields; this defaults roleKey to `patient` when role is nested under `user`. RoleAuth page avoids this by reshaping before `login()`.
- **PASS:** Backend enforces role/approval checks (pending institutional users cannot login until approved; admin registration blocked).
- **PASS:** Protected routes exist for role dashboards.
- **PARTIAL:** No frontend logout wiring to backend token revocation endpoint; local logout only clears localStorage state.
- **PARTIAL:** Token stored in localStorage (common for SPA dev, but needs deployment hardening review).

## Database configuration risks

- **FAIL (deployment):** `spring.jpa.hibernate.ddl-auto=update` (dev-only) with MySQL; no migration tool configured in pom.
- **FAIL (deployment):** `app.seed.enabled` defaults to true (demo seed behavior may be unintended in real deployments).
- **PARTIAL:** MySQL URL defaults include `createDatabaseIfNotExist=true`, `useSSL=false`, `allowPublicKeyRetrieval=true` (dev convenience, review for prod).
- **PASS:** DB password is not hardcoded; empty default with env var (`DB_PASSWORD`).
- **NOT VERIFIED:** Actual DB connectivity/credentials/runtime schema state.

## Mock data still displayed as real information

- **Admin overview/dashboard cards/lists:** mock (`DashboardOverview.jsx`).
- **Admin hospitals/blood banks/inventory/requests/donors/expiry pages:** mock.
- **Patient dashboard/requests/availability/notifications:** mock.
- **Hospital dashboard/requisitions/requests/availability/directory/notifications:** mock.
- **Blood bank dashboard/queue/inventory/availability/history/notifications/payments:** mock.
- **Home page network stats:** mock (`Home.jsx` via `useMockState`).
- **Reports page:** live backend inventory fetch, but blood-group categories come from static mockData constant (minor).

## Build and test status

- **Frontend build script:** present (`npm run build`). `dist/` exists. **Status: PARTIAL / NOT VERIFIED for current dirty tree.**
- **Frontend tests:** no test script in `package.json`. **Status: FAIL (missing).**
- **Backend tests:** 6 test classes present under `blood-donation/src/test/java/Blood/Donation`. **Status: PRESENT / NOT EXECUTED.**
- **Backend build config:** Maven + Spring Boot 4.2.0 + Java 21; OneDrive-safe build directory redirection configured in pom. **Status: PARTIAL.**
- **Existing reports:** prior phase reports exist in `data-import/reports/`; no Phase 14A report existed before this audit.

## Deployment blockers (prioritized)

1. **FAIL (Blocker):** Most operational UI is mock/localStorage-driven, not connected to Spring Boot APIs (requests, inventory, notifications, role dashboards, admin data views).
2. **FAIL (Blocker):** Auth/session shape bug in general `Login.jsx` can mis-handle roles (admin/hospital/blood bank) vs backend response shape.
3. **FAIL (Blocker):** Dirty/uncommitted workspace with mixed modified/untracked frontend and backend folders; no clean release baseline.
4. **FAIL (Blocker for production):** `ddl-auto=update` and demo seeding defaults enabled; no migration strategy.
5. **PARTIAL:** Frontend/backend contract coverage incomplete (many endpoints unused; no logout/me/password-change wiring).
6. **PARTIAL / NOT VERIFIED:** No verified current build+test run for both frontend and backend in this audit; Leaflet marker asset runtime behavior not verified.

## Prioritized next steps (recommended)

1. **Fix auth session normalization first (no DB changes).** Make `Login.jsx` store the same normalized shape as `RoleAuth.jsx` (or normalize in `AuthContext` based on nested `user` object) and add a small contract test/manual checklist.
2. **Define integration contract map (endpoint-by-endpoint).** For each dashboard action, map to an existing backend endpoint or mark as missing; avoid mockService for production paths.
3. **Replace mock flows with real API calls incrementally (highest value first):** admin approvals (already connected) harden; then hospital/patient request creation + listing; then blood bank queue/approve/reject/fulfill; then inventory.
4. **Wire auth lifecycle:** add logout call to `/api/auth/logout`, optional `/api/auth/me` bootstrap, and consistent 401 handling/session clear.
5. **Gate or remove mock/demo data from production UI.** Keep mock mode only behind explicit dev flag; prevent mock stats from appearing as real network metrics.
6. **Deployment config hardening (no schema changes now):** plan env-specific CORS/base URL, disable seed in non-dev, move from `ddl-auto=update` to migrations + `validate`, review DB SSL/settings.
7. **Verification pass after integration:** run backend tests, frontend build, and manual end-to-end flows (register pending institution -> admin approve -> institution login -> request/inventory flow) in a safe environment.

## Classification summary

- **PASS:** 8 findings (core backend auth, public approved directory filtering, map uses real directory endpoints, existing tests/reports present, etc.)
- **PARTIAL:** 12 findings (API coverage, routing, some pages wired, config/deployment readiness, build freshness)
- **FAIL:** 11 findings (mock-driven dashboards/flows, login session shape mismatch, ddl-auto/seed deployment risks, dirty workspace)
- **NOT VERIFIED:** 4 findings (runtime behavior, DB connectivity, test execution, Leaflet marker runtime)

*End of read-only audit.*
