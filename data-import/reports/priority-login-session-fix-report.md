# Priority Fix 1 — Login and Session Role Integration Report

**Date:** 2026-12-12  
**Workspace:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Scope:** Frontend login/session role integration only (no unrelated phases).  

## Safety compliance

- Java Spring Boot backend kept as-is (no C backend switch).
- No users created/deleted. No passwords changed/reset. No admin credentials reset.
- No MySQL records modified. No database schema changes.
- No secrets, passwords, or token values exposed in this report.
- Existing features preserved where not directly related to login/session.

## Starting point

Read-only audit used as starting point: `data-import/reports/phase-14a-integration-readiness-audit.md` (Phase 14A).

## Files inspected

- Frontend: `src/pages/Login.jsx`, `src/pages/RoleAuth.jsx`, `src/context/AuthContext.jsx`, `src/context/authSession.js` (new), `src/services/api.js`, `src/App.jsx`, `src/pages/Register.jsx`, `src/pages/InstitutionalRegistration.jsx`, `src/layouts/DashboardLayout.jsx`, `src/pages/DashboardOverview.jsx`, `src/pages/PatientDashboard.jsx`, `src/pages/HospitalDashboard.jsx`, `src/pages/BloodBankDashboard.jsx`
- Backend (shape/behavior confirmation): `blood-donation/src/main/java/Blood/Donation/dto/AuthDtos.java`, `blood-donation/src/main/java/Blood/Donation/controller/AuthController.java`, `blood-donation/src/main/java/Blood/Donation/service/AuthService.java`, `blood-donation/src/main/java/Blood/Donation/config/SecurityConfig.java`
- Tests: `blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java`, `blood-donation/src/test/resources/application.properties`

## Actual backend login response shape (confirmed)

`POST /api/auth/login` returns `AuthDtos.LoginResponse`:

```json
{
  "accessToken": "<opaque-token>",
  "tokenType": "Bearer",
  "expiresInSeconds": 86400,
  "user": {
    "id": 1,
    "email": "user@example.com",
    "fullName": "Name",
    "phone": "...",
    "role": "ADMIN|PATIENT|HOSPITAL|GOVERNMENT_BLOOD_BANK|PRIVATE_BLOOD_BANK",
    "accountStatus": "ACTIVE|...",
    "linkedEntityId": 123,
    "createdAt": "..."
  }
}
```

Notes (from backend):
- Login rejects bad credentials with 401 ("Incorrect email or password.").
- Login rejects inactive/not-approved accounts with 401 ("This account is not active yet..." / "This hospital account is not approved yet." / "This blood-bank account is not approved yet.").
- `UserDto` never exposes password/hash. Token is returned once; only hash is stored server-side.

## Findings (before this fix pass)

The working tree already contained partial login/session refactors (dirty workspace). The key issue from the audit was addressed in principle, but the following issues remained:

1. **Pending-approval detection gap (frontend):** Login/RoleAuth detected only `"not active yet"`, but backend also returns `"not approved yet"` for pending hospital/blood-bank accounts. Pending institutional accounts could be shown a misleading "credentials do not match" message instead of a pending-approval message.
2. **Session normalization consistency:** Role label was taken from caller-provided value instead of the normalized backend role; RoleAuth passed extra roleLabel/institutionName overrides. Normalization logic was embedded in `AuthContext.jsx` (React-coupled), making it harder to test/reuse.
3. **Logout local-only:** AuthContext cleared local storage but did not attempt backend token revocation (`POST /api/auth/logout` exists). Local session clear was required; server revocation was not attempted.
4. **Error-shape consistency:** RoleAuth treated non-connection errors (including invalid server response shape) as "Unable to connect to server".
5. **Mock/autofill credentials:** already removed from Login/RoleAuth in the working tree (confirmed by code inspection/grep).

## Changes made

### 1) Single normalized session contract (`src/context/authSession.js`, new)
- Added pure helper module (no React dependency) exporting `STORAGE_KEY`, `HOME_BY_ROLE`, `roleKeyFromBackendRole`, `normalizeAuthSession`, `isPendingApprovalMessage`.
- `normalizeAuthSession` accepts either the real backend login response (`{accessToken,...,user:{...}}`) or an already-normalized session.
- Requires `accessToken` and a valid role; returns `null` for invalid/incomplete sessions.
- Maps backend roles to frontend route keys: `ADMIN -> admin`, `PATIENT -> patient`, `HOSPITAL -> hospital`, `GOVERNMENT_BLOOD_BANK/PRIVATE_BLOOD_BANK -> bloodbank`.
- Normalizes/stores safe session fields: token/type/expiry, id/email/fullName/phone, backend role, roleKey, derived roleLabel, accountStatus, linkedEntityId, institutionName, ownerId/bankId/bankType.
- `isPendingApprovalMessage` treats both "not active yet" and "not approved yet" as pending-approval responses.

### 2) Auth context hardened (`src/context/AuthContext.jsx`)
- Re-exports normalization helpers for compatibility.
- Restores session from localStorage on load using `normalizeAuthSession`; invalid/missing-token/invalid-role stored sessions are cleared.
- `login()` normalizes backend response, throws on invalid response, stores normalized session, returns normalized session for redirect.
- `logout()` clears local session immediately and then performs a best-effort backend `POST /api/auth/logout` with the bearer token (fire-and-forget, errors ignored). No token/password logging.

### 3) Login page (`src/pages/Login.jsx`)
- Continues to submit original registered email (trimmed) + password to `POST /api/auth/login`.
- Stores normalized session via `login(data)` and redirects by normalized `roleKey` (`HOME_BY_ROLE`).
- Handles 401 pending-approval vs invalid-credentials using shared helper; handles 403, server errors, network errors, and invalid response shape.
- No mock/autofill credentials present.

### 4) Role portal login (`src/pages/RoleAuth.jsx`)
- Continues to submit original registered email (trimmed) + password to `POST /api/auth/login`.
- Rejects role/portal mismatch before storing session.
- Stores normalized session via `login(data)` and redirects by normalized `roleKey`.
- Uses same pending-approval/invalid-credentials handling and invalid-response handling as general login.
- No mock/autofill credentials present.

### 5) Backend test strengthened (`blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java`)
- Extended login-role contract test to include `private_blood_bank`.
- Asserted login response fields needed by frontend normalizer: `accessToken`, `tokenType`, `expiresInSeconds > 0`, `user.email/fullName/role/accountStatus/id`, and absence of password/hash.

## Session/redirect behavior (result)

- General login (`/login`): accepts any valid backend role, normalizes session, redirects by role (`ADMIN -> /dashboard`, `PATIENT -> /patient/dashboard`, `HOSPITAL -> /hospital/dashboard`, government/private blood bank -> `/bloodbank/dashboard`).
- Portal login (`/patient|hospital|bloodbank/login`): requires matching portal role before session is stored; then redirects by normalized role.
- Protected routes (`src/App.jsx`): unauthenticated users redirected to `/login`; wrong-role users redirected to their own role home.
- Pending/unapproved/inactive accounts: cannot log in (backend 401) and therefore cannot obtain a protected session; frontend shows pending-approval message for "not active yet"/"not approved yet".
- Invalid credentials: show clear error; no session stored.
- Refresh/reload: stored session is re-normalized; invalid stored session is cleared.
- Logout: local session cleared; backend revocation attempted best-effort.

## Tests run / evidence

### Backend (H2, no real MySQL)
Command (from `blood-donation/`): `.\mvnw.cmd test --no-transfer-progress`

Result:
- **BUILD SUCCESS**
- **Tests run: 52, Failures: 0, Errors: 0, Skipped: 0**
- Includes `ApiIntegrationTests` (login role/shape contract, invalid credentials, pending approval/rejection flows, logout token revocation, etc.).

### Frontend production build
Command (from workspace root): `npm run build`

Result:
- **Built successfully** (`vite v6.4.6`, `✓ 1671 modules transformed`, `✓ built in 2.57s`).

### Frontend normalization smoke check (local Node, no DB)
Command: `node --input-type=module` importing `src/context/authSession.js` with representative backend-shaped payloads.

Observed:
- ADMIN -> `roleKey=admin`, home `/dashboard`
- PATIENT -> `roleKey=patient`, home `/patient/dashboard`
- HOSPITAL -> `roleKey=hospital`, home `/hospital/dashboard`
- GOVERNMENT_BLOOD_BANK -> `roleKey=bloodbank`, label `Government Blood Bank`, home `/bloodbank/dashboard`
- PRIVATE_BLOOD_BANK -> `roleKey=bloodbank`, label `Blood Bank`, home `/bloodbank/dashboard`
- Missing token -> `null` (rejected)
- Invalid role -> `null` (rejected)
- Pending message detection: matches "not active yet" and "not approved yet"; does not match wrong-password message.

## Not run / not claimed

- **No live MySQL authentication was tested.** No real database connection/login was performed.
- No end-to-end browser UI automation was run in this pass.
- No backend runtime was started against real MySQL.
- Existing unrelated dirty-worktree files were not reverted.

## Remaining risks / notes

- Frontend automated UI tests are not configured in this project (no `test` script); backend integration tests and frontend build were run.
- `api.js` surfaces 401 errors but does not globally auto-clear stale sessions; ProtectedRoute still blocks unauthenticated access and login normalization clears invalid stored sessions on reload.
- Backend deployment-hardening items from the audit remain separate (e.g., `ddl-auto=update`, seed defaults, CORS/env config) and were not changed.