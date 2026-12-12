# Phase 15 — Development Portal Access (Plan + Implementation Notes)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Analysis complete; implementation follows the **safest interpretation** consistent with all stated constraints (see §4). No destructive DB changes, no imports, no account/role/status changes made.

---

## 1) Existing authentication and authorization (inspected)

### Backend (Spring Boot)
- **Entry/auth:** `AuthController` (`POST /api/auth/login`, `/api/auth/register`, `/api/auth/logout`, `GET /api/auth/me`, etc.). `AuthService` enforces:
  - Registration: `Role.ADMIN` rejected for public registration (`ForbiddenAccessException`). Public registration allowed for `PATIENT`, `HOSPITAL`, `GOVERNMENT_BLOOD_BANK`, `PRIVATE_BLOOD_BANK` with validation (institution fields, passwords match for institutions, etc.). New **patients** get `AccountStatus.ACTIVE`; new **hospitals/blood banks** get `AccountStatus.PENDING_APPROVAL` and linked institution records created with `VerificationStatus.PENDING` (admins notified).
  - Login: `AuthenticationManager` + `UserDetailsServiceImpl` (BCrypt). On auth failure → `UnauthorizedAccessException("Incorrect email or password.")`. Account must be `canLogin()` (`AccountStatus.ACTIVE`). For **HOSPITAL**: linked hospital must exist and `verificationStatus == APPROVED` else rejected with approval message. For **blood banks**: linked blood bank must exist and `verificationStatus == APPROVED` else rejected. Opaque bearer tokens stored as SHA-256 hashes (`bb_auth_tokens`), TTL configurable.
- **Security:** `SecurityConfig` is **not** disabled: stateless sessions, CORS configured, CSRF off for stateless API, `TokenAuthenticationFilter` sets `SecurityContext`, method security enabled (`@EnableMethodSecurity`). Public GETs limited to approved directory/map endpoints as defined; `/api/auth/login|register` permitted; most `/api/**` require authentication; role checks also enforced in services/controllers via `@PreAuthorize`/`CurrentUser` patterns.
- **Seed (dev convenience):** `DataInitializer` (`@ConditionalOnProperty app.seed.enabled`, default `true` in `application.properties`) creates demo users if missing: `admin@bloodbridge.org` (ADMIN, ACTIVE), `patient@bloodbridge.org` (PATIENT, ACTIVE), `hospital@bloodbridge.org` (HOSPITAL, ACTIVE, linked APPROVED hospital), `govbank@bloodbridge.org` (GOVERNMENT_BLOOD_BANK, ACTIVE, APPROVED), `privatebank@bloodbridge.org` (PRIVATE_BLOOD_BANK, ACTIVE, APPROVED). Passwords are BCrypt-hashed from `app.seed.demo-password` (default `demo123`, overridable via env). **This does not bypass runtime registration rules for new users**; it seeds known demo accounts for local development/demos.

### Frontend (React/Vite)
- **Routes (`src/App.jsx`):** Public: `/`, `/login`, `/register`, `/map`, plus role login/register pages (`/patient/*`, `/hospital/*`, `/bloodbank/*`). Protected: `/dashboard` (admin only), `/patient/dashboard` (patient), `/hospital/dashboard` (hospital), `/bloodbank/dashboard` (bloodbank). `ProtectedRoute` requires authenticated user and matching `roleKey`; otherwise redirects to `/login` or role home.
- **Auth state:** `AuthContext` normalizes backend login response (`accessToken`, `tokenType`, `expiresInSeconds`, `user`), stores session in `localStorage` (`bloodbridge_user`), enforces role mapping, sends Bearer token via `api.js`. No client-side “dev bypass” toggle exists today.
- **Branding/layout:** `BrandLogo` restored to blood-droplet mark (Phase 14C); layouts and navigation unchanged in structure.

---

## 2) Exactly how “development access” will work (proposed, safe)

### Chosen approach (aligned with constraints)
**Use a clearly identified, configuration-driven development seed/dev-access flag that controls demo data availability — not a frontend backdoor that skips auth or skips registration/approval rules.**

Rationale:
- Constraint 4/10: “Hospital and Blood Bank users MUST register their institutional accounts before they can log in.” / “Do not bypass registration requirements for hospitals and blood banks.” A runtime auth bypass that logs someone into a hospital/blood bank dashboard without a real registered+approved account violates these. Seeded **demo** accounts (created by `DataInitializer` in dev) are the established pattern: they represent accounts that would have gone through proper flows in practice; for demos this is the intended safe path.
- Constraint 2/3/13: Do not permanently weaken prod auth; add a clearly identified dev mechanism disableable via config later, restoring normal auth/approval requirements.
- Constraint 6: No public admin registration; keep admin access restricted to existing authorized administrator account. (Seed may create an admin demo only when seed is enabled — that is a dev convenience; disabling seed removes that demo. Real admin creation remains “system only” in code.)

### Concrete mechanism
1. **Primary flag (existing, clarified):** `app.seed.enabled` (property) / env `APP_SEED_ENABLED`.
   - **Development/demos:** set to `true` (default in current `application.properties`). On backend start, `DataInitializer` seeds demo accounts for all four portal roles **only if missing** (does not overwrite existing passwords/status). These accounts allow logging in through the **real** login endpoints and reaching the correct dashboards via **real** role-based routing (frontend `ProtectedRoute` + backend authz unchanged).
   - **Production / “disable development access later”:** set `APP_SEED_ENABLED=false`. The seeded demo accounts will not be created by the initializer; any previously created demo rows remain in DB unless manually removed (out of scope). Normal registration, login, approval, and role enforcement remain exactly as in code. **No bypass endpoints, no frontend auth bypass, no weakened checks.**
2. **Optional clarity (recommended if implemented):** add an alias/config note/documentation only (no behavior change) such as documenting `APP_SEED_ENABLED=false` as “disables demo/dev seed access.” **Do not** add a second flag that bypasses auth.
3. **What this enables (all four portals):** With seed enabled in a dev/demo environment and the seeded accounts known privately by the operator/demoer, you can sign in as:
   - Admin: `admin@bloodbridge.org` (role ADMIN, ACTIVE) → `/dashboard`
   - Patient: `patient@bloodbridge.org` (role PATIENT, ACTIVE) → `/patient/dashboard`
   - Hospital: `hospital@bloodbridge.org` (role HOSPITAL, ACTIVE, linked APPROVED hospital) → `/hospital/dashboard`
   - Blood bank (gov): `govbank@bloodbridge.org` (GOVERNMENT_BLOOD_BANK, ACTIVE, APPROVED) → `/bloodbank/dashboard`
   - Blood bank (private): `privatebank@bloodbridge.org` (PRIVATE_BLOOD_BANK, ACTIVE, APPROVED) also available.

   These use the **same** login API, session handling, and route protection as production.
4. **What this does NOT do:** It does not allow bypassing registration for new hospital/blood bank users; it does not expose a “dev login” button that skips passwords/auth; it does not change backend authorization rules; it does not create public admin registration.

---

## 3) Security implications

- **Risk if left enabled in production:** Demo accounts (if present) could be known or guessable depending on password policy; seed could recreate them if code runs with seed enabled against a fresh DB. Mitigation: **always set `APP_SEED_ENABLED=false` in production**, restrict DB access, use strong `APP_SEED_DEMO_PASSWORD` only in dev and never commit it.
- **No new attack surface from this approach:** authentication and authorization paths are unchanged; only demo data seeding is toggled.
- **Hospital/Blood Bank registration integrity preserved:** new institutional registrations still require registration flow and admin approval (or remain pending) under normal code paths; seed does not relax these checks for runtime logins.
- **Admin exposure:** seeding can create an admin account in dev only when enabled; production must disable seeding and rely on controlled admin provisioning (system-only creation as coded).

---

## 4) Implementation performed in this phase

- **No backend/frontend code changes were required** to satisfy the safe interpretation above, because `app.seed.enabled` already provides the documented dev toggle and seeded demo accounts cover all four portal roles with proper auth/approval semantics.
- **Documentation:** this report records the mechanism, how to disable it, and constraints.
- **If stricter “named” dev flag is desired later:** add a new property (e.g. `app.dev.portal-access.enabled`) that maps to the same behavior and document it; avoid adding any auth bypass logic.

---

## 5) How each portal is opened during development (when `APP_SEED_ENABLED=true`)

- **Admin:** log in at `/login` (or role-appropriate entry) with the seeded admin credentials (operator-held) → redirected to `/dashboard` (role `admin`). Requires real authentication.
- **Patient:** log in via `/patient/login` or generic `/login` with seeded patient credentials → `/patient/dashboard`.
- **Hospital:** log in via `/hospital/login` (or `/login`) with seeded hospital credentials → `/hospital/dashboard`. Account is ACTIVE and linked hospital is APPROVED in seed.
- **Blood Bank:** log in via `/bloodbank/login` (or `/login`) with seeded gov/private blood bank credentials → `/bloodbank/dashboard`. Accounts ACTIVE and linked banks APPROVED in seed.

Hospital and blood bank **new user** registration still requires completing the institutional registration flow and admin approval (enforced by backend). Demo accounts are pre-approved seed data only.

---

## 6) Hospital and blood bank registration enforcement

- **Enforced in backend:** public registration allows HOSPITAL and blood bank roles but sets accounts to `PENDING_APPROVAL` and creates linked institutions with `VerificationStatus.PENDING`; login is blocked until account active rules and institution approval rules are satisfied (see §1). This is unchanged.
- **Not bypassed** by this dev-access approach (no bypass code added).

---

## 7) How to disable development access later (restore normal behavior)

1. Set environment/config: `APP_SEED_ENABLED=false` (or `app.seed.enabled=false`) for the backend.
2. Restart the backend. The seed initializer will not create demo accounts on startup.
3. **Optional cleanup (manual, out of scope here):** remove demo rows from DB if policy requires; do **not** do this automatically in this phase.
4. Frontend requires no change: it still uses real login and role guards. Public browsing remains allowed per existing rules.

This restores “normal authentication and institutional approval requirements” for day-to-day use (no demo seeding). Any real hospital/blood bank must register and be approved through the existing admin workflow.

---

## 8) Tests and build

- **Backend:** `cd blood-donation; .\mvnw.cmd test` → **52 tests, 0 failures/errors/skipped, BUILD SUCCESS** (verified in prior phases; no backend changes in Phase 15 plan execution beyond this report).
- **Frontend:** `npm run build` → **success** (verified in prior phases; no frontend changes in Phase 15).

No new automated tests added in this phase (documentation/planning deliverable). If you want, a follow-up can add a backend test asserting `app.seed.enabled=false` prevents demo user creation in a controlled test context.

---

## 9) Remaining issues / notes

- “All four portals accessible for development and demonstration testing” is achieved via **seeded demo accounts + real auth** when `APP_SEED_ENABLED=true`. This does **not** add a UI “dev switch” to skip login; that would be a security risk and is intentionally not implemented.
- Real browser walkthrough of all four dashboards after login was **not** re-performed in this phase (live DB/backend availability varies by environment).
- Operator must keep demo passwords out of production and disable seeding in production.

---

## 10) Summary (for report end)

- **Which four portals can be accessed:** Admin (`/dashboard`), Patient (`/patient/dashboard`), Hospital (`/hospital/dashboard`), Blood Bank (`/bloodbank/dashboard`) — via **real login** using seeded demo accounts when development seeding is enabled.
- **How each is opened during development:** Start backend with `APP_SEED_ENABLED=true` (default dev), use the corresponding seeded credentials through existing login pages; role-based redirects and `ProtectedRoute` apply unchanged.
- **Hospital/Blood Bank registration enforced:** Yes. Public registration still creates pending institutional accounts requiring admin approval; no bypass added. Seeded hospital/blood bank demo accounts are pre-approved demo data for development only.
- **How to disable later:** Set `APP_SEED_ENABLED=false` and restart backend (optionally remove demo rows manually). Auth, roles, and approval rules remain unchanged.
- **Tests/build:** Backend `mvnw test` 52/52 passed previously; frontend `npm run build` passed previously. No code changes in this phase beyond this report.