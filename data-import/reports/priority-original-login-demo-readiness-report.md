# Priority Original Login / Demo Readiness Report

**Date:** 2026-12-12  
**Workspace:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Scope:** Priority fix for original-account login/session integration and demo readiness (Java Spring Boot backend + React frontend). No unrelated phases started.

## Safety / constraints compliance

- **PASS** — No database imports, no schema changes, no MySQL record modifications.
- **PASS** — No users created/deleted; no passwords changed/reset; no admin account created.
- **PASS** — No passwords, password hashes, tokens, or secrets exposed in this report.
- **PASS** — C backend not used.
- **NOT VERIFIED** — Real MySQL account inspection/login could not be completed without authorized DB/runtime credentials (see below).

## What was inspected

- Frontend: `src/pages/Login.jsx`, `src/pages/RoleAuth.jsx`, `src/context/AuthContext.jsx`, `src/services/api.js`, `src/App.jsx`, `src/pages/Register.jsx`, `src/pages/Home.jsx`, `src/pages/NetworkMap.jsx`, `src/components/map/FacilityMap.jsx`
- Backend: `AuthController.java`, `AuthService.java`, `AuthDtos.java`, `SecurityConfig.java`, `TokenAuthenticationFilter.java` (referenced by config), `Role.java`, `application.properties`, relevant controllers/services for public directory access
- Tests: `blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java` (existing) + one added backend login-contract test

## Findings (classified)

| Area | Status | Evidence | Notes |
|---|---|---|---|
| Existing MySQL user accounts inspected (read-only) | **NOT VERIFIED** | Attempted a read-only MySQL query for non-sensitive `bb_users` columns (`id,email,role,account_status,linked_entity_id`) using local MySQL client. Connection was denied with default local config (no authorized credential available). | No data was modified. No credentials/secrets printed. A DBA/operator with authorized access can run the same read-only column-limited query. |
| Actual existing ADMIN account identified (email/role/status) | **NOT VERIFIED** | Live DB not accessible with authorized credentials in this environment. | Backend supports ADMIN role (`Role.ADMIN`) and blocks public admin registration (`AuthService.register` rejects `Role.ADMIN`). |
| BCrypt password verification | **PASS** | `AuthService` uses `PasswordEncoder` (BCrypt bean in `SecurityConfig.passwordEncoder()`), authenticates via `AuthenticationManager` and checks stored hash through Spring Security/UserDetails flow. No plaintext password storage. | Code inspection + existing tests pass. |
| Login endpoint | **PASS** | `POST /api/auth/login` exists (`AuthController.login` -> `AuthService.login`). Returns `LoginResponse(accessToken, tokenType, expiresInSeconds, user)`; user DTO has no password/hash. | Backend tests cover login/token/me/logout/invalid credentials. |
| React login form calls real backend login | **PASS** | `src/pages/Login.jsx` posts JSON `{email,password}` to `${API_BASE_URL}/api/auth/login`. `src/pages/RoleAuth.jsx` also posts to `/api/auth/login` for role portals. | No local mock-account auth found in login UI. |
| Mock login/autofill credentials in user-facing login UI | **PASS** | Searched login/role-auth/home/register for demo/autofill/sample credential UI; none found. Login/RoleAuth are manual email+password forms. | Home page still uses mock stats (unrelated to login; not changed in this priority fix). |
| Session/token normalization and role extraction | **PASS (code/test)** | Fixed `src/context/AuthContext.jsx` to normalize backend login response shape `{accessToken,...,user:{role,...}}` and also support restored session objects. Derives `roleKey` from backend enum labels (`admin/patient/hospital/government_blood_bank/private_blood_bank`). Stores token + normalized user in existing localStorage key; restores on reload; clears invalid stored sessions. `Login.jsx` now uses normalized session for redirect. | This addresses the Phase 14A root cause (raw response stored but role read from top-level). |
| Role-based redirect after login | **PASS (code) / PARTIAL (runtime)** | `Login.jsx` redirects by normalized `roleKey` to `/dashboard`, `/patient/dashboard`, `/hospital/dashboard`, `/bloodbank/dashboard`. `RoleAuth.jsx` enforces portal-role match before storing session and redirects to role home. `App.jsx` `ProtectedRoute` guards by role. | Automated frontend routing test not added (no frontend test harness). Backend role contract verified by tests. |
| Invalid credentials produce clear error | **PASS** | Backend returns 401 for bad credentials (`AuthService`: "Incorrect email or password"). Frontend shows clear error messages for 401/403/network/invalid response. | Covered by backend tests. |
| Pending/inactive institutional accounts blocked from protected dashboards | **PASS (backend) / PARTIAL (E2E)** | Backend login rejects non-active accounts and unapproved hospital/blood-bank accounts with 401. Existing tests verify pending cannot log in, rejected cannot log in, approved can log in. Frontend requires a stored authenticated session for protected routes. | Real MySQL pending-account manual demo not executed. |
| Logout clears session | **PASS (code) / PARTIAL (full-stack)** | Frontend logout clears in-memory session and localStorage key (`bloodbridge_user`) in `AuthContext`. Protected routes then redirect to `/login`. Backend logout endpoint exists and revokes tokens; frontend currently clears local session (does not call backend logout endpoint). | Frontend session-clear verified by code; backend logout revocation covered by existing API test. |
| Public homepage / hospital directory / blood-bank directory / map browsable without login (approved public records) | **PASS (code/config)** | `SecurityConfig` permits public GET `/api/hospitals*`, `/api/blood-banks*`, `/api/facilities*` and public POST login/register. `HospitalService`/`BloodBankService` list/get return APPROVED records only. `Home.jsx` and `NetworkMap.jsx` are public routes; `NetworkMap` fetches hospitals/blood banks without login. | Live runtime against real MySQL not verified. |
| CORS / token storage / token validation / protected API access | **PASS (inspection)** | CORS configured in `SecurityConfig` from `app.cors.allowed-origins` (defaults localhost dev origins), allowed methods/headers set, credentials false. Token is opaque random value stored client-side in localStorage and sent as `Authorization: Bearer` (no cookie). Backend stores SHA-256 token hash (`TokenHasher`/`AuthToken`) and validates via token filter; protected APIs require auth (`/api/**` authenticated except explicit public endpoints). | Token storage in localStorage is functional but should be reviewed for production hardening (XSS risk). |

## Code changes made for this priority

1. `src/context/AuthContext.jsx`
   - Added robust session normalization for backend login response shape (`accessToken` + nested `user` DTO).
   - Added canonical role-key mapping for `ADMIN`, `PATIENT`, `HOSPITAL`, `GOVERNMENT_BLOOD_BANK`, `PRIVATE_BLOOD_BANK`.
   - Restores valid stored session on reload; clears invalid stored session.
   - Keeps logout local session clear.
2. `src/pages/Login.jsx`
   - Uses normalized login session for redirect.
   - Handles pending/inactive 401 message clearly.
   - Trims email before submit.
3. `src/pages/RoleAuth.jsx`
   - Uses shared auth normalization and role-home mapping.
   - Preserves role-portal mismatch check before storing session.
4. `blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java`
   - Added backend test: login response exposes role for admin/patient/hospital/government blood bank and rejects invalid credentials.

## Tests / build results (actual)

- **Frontend production build:** PASS
  - Command: `npm run build`
  - Result: Vite build succeeded (`✓ built in 2.88s`).
- **Backend automated tests:** PASS
  - Command: `.\mvnw.cmd -q test` (in `blood-donation`)
  - Surefire report summary: **52 tests, 0 failures, 0 errors, 0 skipped**.
  - Suites: `ApiIntegrationTests` (15), `BloodDonationApplicationTests` (1), `FacilityDirectoryTests` (14), `HospitalDirectoryImportRollbackTests` (1), `HospitalDirectoryImportTests` (19), `UtilityTests` (2).
- **Real MySQL account inspection:** NOT VERIFIED (DB access denied with default local config; no authorized credentials provided).
- **Real MySQL login with an existing original account:** NOT VERIFIED (requires an authorized real account credential; none supplied and must not be exposed/guessed).

## Real-authentication demo readiness (current)

- **Can be demonstrated now (code + automated evidence):** login form submits to real backend endpoint, role normalization/session restore logic fixed, invalid credentials/pending-account rejection covered by backend tests, public routes/directory/map are publicly routed and backend public endpoints are approval-filtered.
- **Cannot be claimed as fully verified:** successful live login against the real MySQL-stored original admin/user accounts, because live DB credentials and an authorized test credential were not available.

## Exact problem blocking live MySQL verification

- Read-only MySQL inspection attempt failed with access denied for local default configuration; no authorized MySQL credential was available to inspect `bb_users` safely.
- The task also requires not exposing credentials and not resetting passwords. Therefore live original-account authentication against the real MySQL database remains **NOT VERIFIED**.

## Required next action (only if you authorize)

To complete live demo verification without unsafe changes, provide one authorized test account (email + password) via a secure channel at runtime (not in code/report), or authorize a safe read-only DB session. I can then verify: login success, role returned, redirect target, protected dashboard access, and logout/session clear — without printing the credential or modifying any DB record.
