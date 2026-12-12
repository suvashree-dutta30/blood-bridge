# Phase 13 — Public Access, Authentication and Admin Workflow

**Date:** 2026-12-12 · Real MySQL unchanged (no import, schema change, account creation/
promotion, or password reset performed). Credentials are never printed or stored here.

## Completed (verified by tests/build)

### Backend security & public access
- `SecurityConfig`: public `GET` only for `/api/hospitals`, `/api/hospitals/{id}`,
  `/api/blood-banks`, `/api/blood-banks/{id}`, `/api/facilities`, `/api/facilities/{id}`.
  Everything else under `/api/**` still requires authentication. No auth was disabled.
- Public visibility is **APPROVED-only at the service layer**, including single-id lookups:
  hospital list/by-city and get, blood-bank list (approved-filter query) and get, facility
  directory list/get all exclude `PENDING`/`REJECTED`. Pending institutions return 404 publicly.
- `CurrentUser` hardened server-side: admin actions require `ADMIN` **and** an active account;
  patient/hospital/blood-bank own-profile access requires correct role + loginable account;
  hospital/blood-bank own-profile access additionally requires institution `APPROVED`.
  Ownership remains scoped by `user.id` (`findByUserId`); frontend hiding is never relied on.
- `UserService.updateStatus` now refuses generic status changes for hospital/blood-bank
  accounts, forcing the synced institutional review endpoint (prevents bypass).

### Registration / login / approval
- Institutional registration validates: full/contact name, phone, institution name, address,
  city, **district**, state, official email (defaults to login email), hospital registration
  number (+ duplicate registration-number check), password + **confirm password match**.
  Duplicate login email → conflict. Passwords BCrypt-hashed; never returned in DTOs.
- New institutions are `PENDING` (account `PENDING_APPROVAL`, institution `PENDING`).
  **Login with the exact registered email/password is blocked (401) until approval** —
  enforced both by account status and an institution-`APPROVED` check in `AuthService.login`.
- Login asks only email + password. No letter/digit/length questions or hints anywhere in
  login/registration UI. (Backend `ChangePasswordRequest` keeps its 8–72 rule; registration
  has no `@Size` password rule, matching “display policy only if enforced”.)
- Admin queue `GET /api/admin/registrations/pending` (ADMIN-only, read-transactional,
  credential-free DTO: institution, type, registration date, status, contact, address/city/
  district/state, hospital registration number) and
  `PATCH /api/admin/registrations/hospitals/{id}` / `.../blood-banks/{id}` with
  `APPROVED`/`REJECTED` only. Approval syncs institution + account (`ACTIVE`/`SUSPENDED`)
  in one transaction and notifies the institution (in-app).
- Registration creates de-duplicated in-app admin notifications
  (`notifyAdminsOnce` + `existsByRecipientIdAndTypeAndMessage`); **no email is claimed**.
- No public admin registration: `register` with role `ADMIN` → 403 (tested).

### Administrator accounts (inspected, unchanged)
- Previously verified read-only against real MySQL (Phase 10E.6-era checks):
  `admin@bloodbridge.org` exists as `ADMIN`/`ACTIVE` with a password hash;
  `sangitahalder1279@gmail.com` does **not** exist in `bb_users`.
- The requested login for `sangitahalder1279@gmail.com` is therefore **blocked**: that
  account does not exist, and creating it, promoting an account, or resetting a password
  is prohibited without explicit approval under the overnight/master rules. No such action
  was taken, and the user-supplied password was not used or stored anywhere.
  **Next step (needs your explicit approval):** tell us whether to (a) keep using the
  existing `admin@bloodbridge.org`, or (b) authorize creating/seeding the requested admin
  through a controlled, out-of-band process. Until then, do not expect that Gmail login to work.

### Frontend
- Real API login (`Login.jsx`, `RoleAuth.jsx`): email+password only, role-checked portal
  login, registered-email credential use, pending-account message. No demo autofill/buttons.
- Real institutional/patient registration (`InstitutionalRegistration.jsx` via RoleAuth
  register modes): required institutional fields incl. district + confirm password;
  honest “pending administrator approval” success state; no fake success.
- `ROLE_ACCOUNTS` demo export removed from `mockData.js` (was unused by active login).
- `Approvals.jsx` rewritten to the real admin registrations API (load/approve/reject,
  honest empty/error states) — no more mock approvals.
- `NetworkMap.jsx`: demo-facility fallback **removed**; map shows only backend facilities
  with honest loading/error/empty states and a working retry. Public access works logged-out
  because directory GETs are now public.
- `Reports.jsx` (analytics): graph preserved, data now from `GET /api/inventory/shared`;
  honest empty/unavailable states; hard-coded “FY 2026-27” period card removed.
- Logout clears `bloodbridge_user` localStorage + context state (`AuthContext.logout`).

### Database / migration
- `district` added to Hospital/BloodBank entities+DTOs (additive, nullable).
  `bb_facility_directory.district` already existed. **Not applied to real MySQL.**
- Reviewed migration prepared: `blood-donation/src/main/resources/db/migration/V13__add_institution_district.sql`
  (additive nullable columns only). Apply only with explicit approval after backup,
  using `ddl-auto=validate` thereafter — never `ddl-auto=update` on real MySQL.
  **Consequence until applied:** backend with `validate` against real MySQL may fail if the
  columns are absent; H2 tests create the schema and pass.

## Partially completed
- Mock-backed dashboards remain for parts of the app (`Home`, `DashboardOverview`,
  patient/hospital/blood-bank dashboards, Requests, Inventory, Donors, several role
  components still use `data/mockService`). Auth, approvals, map and reports are real;
  full migration of every dashboard widget to API data is outstanding work, not claimed done.
- Backend seed/demo accounts (`DataInitializer`, DemoPaymentController) still exist for
  local/H2 development and test logins; they are not used by the frontend login UI.
  Keep `APP_SEED_ENABLED=false` against any real deployment.
- Frontend has no automated test suite in this repo; verification was build + backend
  MockMvc integration tests (below).

## Blocked (needs approval / external input)
1. Admin login for `sangitahalder1279@gmail.com` — account absent; see above.
2. Real-MySQL `district` columns — migration approval required (file ready).
3. Real-MySQL ADMIN import dry-run (Phase 10F §6) — needs env DB creds + existing admin login.
4. Any hospital/blood-bank data import into real MySQL — explicit approval required; not done.

## Tests (executed)
- Backend full suite (H2 disposable): **Tests run: 51, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS**
  (PowerShell reports exit 1 from a Mockito stderr warning despite BUILD SUCCESS).
  Includes new/updated Phase 13 tests: public directory without login, pending hidden (404)
  + login blocked, admin queue visibility, reject→still blocked, approve→login with registered
  email + `/me` access + public visibility, admin notification created, ADMIN registration
  forbidden, non-admin queue forbidden, district/confirm-password validation, duplicate email,
  cross-hospital request access (via real approval flow).
- Frontend: `npm run build` — **passed** (1670 modules).

## Manual steps for the user
1. Approve/apply `V13__add_institution_district.sql` on a backed-up real DB (or confirm columns exist), then run backend with `validate` + `APP_SEED_ENABLED=false`.
2. Sign in as the existing admin (`admin@bloodbridge.org`, your known password) → Dashboard → Approvals to review pending institutions.
3. Register a hospital/blood bank at `/hospital/register` or `/bloodbank/register` with its official email + password; confirm admin notification + queue entry; approve; sign in with the **same** email/password.
4. Browse `/` and `/map` logged out — approved facilities only should appear.
