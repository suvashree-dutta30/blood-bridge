# Phase 15B — Development Login Recovery (Diagnosis + Proposed Safe Fix)

**Date:** 2026-12-12  
**Scope:** Diagnose why `patient@bloodbridge.org` (and potentially other demo accounts) cannot log in with the configured default demo password (`demo123` by default). Propose a **dev-only**, narrowly scoped recovery. **No changes made in this phase.**

**Constraints (must hold):** No password/hash/token/secret exposure in logs/reports. No changes to unrelated accounts/roles. No disabling auth/role auth. No production auth behavior changes. No DB/schema/import/migration changes until an approved, explained change is made.

---

## 1) `bb_users` entity and DB mapping (inspected)

- **Entity:** `blood-donation/src/main/java/Blood/Donation/entity/User.java`
- **Table:** `@Table(name = "bb_users", uniqueConstraints = @UniqueConstraint(name="uk_bb_users_email", columnNames="email"))`
- **Key columns (relevant):**
  - `id` (PK, auto)
  - `email` (nullable false, unique, length 190) — stored as provided; lookups use `findByEmailIgnoreCase`
  - `password_hash` (nullable false, length 100) — BCrypt hash only; **never exposed in API**
  - `full_name`, `phone`
  - `role` (enum, STRING, length 40)
  - `account_status` (enum, STRING, length 30), default `ACTIVE` in entity field initializer (see `AccountStatus`)
  - `linked_entity_id` (nullable) — links to patient/hospital/blood bank record
  - `created_at`, `updated_at` (timestamps)

This confirms the table is **`bb_users`** (not `users`).

---

## 2) DataInitializer demo-account creation logic (inspected)

- **File:** `blood-donation/src/main/java/Blood/Donation/config/DataInitializer.java`
- **Gated by:** `@ConditionalOnProperty(prefix="app.seed", name="enabled", havingValue="true")` (default `true` in `application.properties`: `app.seed.enabled=${APP_SEED_ENABLED:true}`).
- **Demo password source:** `@Value("${app.seed.demo-password}") String demoPassword;` with default `app.seed.demo-password=${APP_SEED_DEMO_PASSWORD:demo123}`.
- **Demo emails created/ensured (if missing):**
  - `admin@bloodbridge.org` (Role.ADMIN, ACTIVE)
  - `patient@bloodbridge.org` (Role.PATIENT, ACTIVE; linked Patient record created/ensured in that flow)
  - `hospital@bloodbridge.org` (Role.HOSPITAL, ACTIVE; linked Hospital ensured with `VerificationStatus.APPROVED`)
  - `govbank@bloodbridge.org` (Role.GOVERNMENT_BLOOD_BANK, ACTIVE; linked BloodBank APPROVED)
  - `privatebank@bloodbridge.org` (Role.PRIVATE_BLOOD_BANK, ACTIVE; linked BloodBank APPROVED)

**Critical behavior:** `account(email, role, fullName)` does:
```java
return userRepository.findByEmailIgnoreCase(email).orElseGet(() -> {
  // create new User, set passwordHash = passwordEncoder.encode(demoPassword), ACTIVE, save
});
```
If the user **already exists**, it returns the existing `User` **unchanged** (no password update, no status reset by this method). Later code may attach/link entities in some cases, but it does **not** rewrite `passwordHash`.

**Implication:** If any demo account was created earlier with a different `app.seed.demo-password`, or its password was changed by any means outside seed, or the row was imported/manually set, **re-running the app with seed enabled will not restore the demo password to the current `demoPassword`**. This is the most likely cause of “Credentials do not match an authorized account.” when trying the default `demo123`.

---

## 3) Why existing demo accounts may not accept the configured dev password

1. **Password hash mismatch (most likely):** `password_hash` was set from a different plaintext (old `demoPassword`, manual change, or different environment) and seed does not overwrite it.
2. **Account not in expected state:** e.g. `account_status != ACTIVE` → login rejected (though symptom text in UI for that path can differ depending on flow; generic “credentials do not match…” is reported here — could also occur in some auth exception paths, but primary gate is password match in normal flow). Also for hospital/blood bank, linked institution must be APPROVED; if missing/unapproved, login can be rejected with approval messages (different UX text in the app) — but the reported issue states the exact generic message shown by the frontend for bad credentials.
3. **Email/case:** login normalizes email (trim + lowercase); lookup is case-insensitive. Unusual DB collation issues are rare but possible; code path expects normalized comparison.
4. **BCrypt algorithm/config:** uses Spring `BCryptPasswordEncoder` (default strength). As long as the same encoder implementation is used for verify as was used conceptually at creation time in this app, hashes from this app are compatible. Mixed systems are out of scope; this app uses BCrypt throughout.

---

## 4) Password configuration and BCrypt (verified)

- `SecurityConfig.passwordEncoder()` returns `new BCryptPasswordEncoder()` (default). `AuthService` and `DataInitializer` use this bean to `encode(...)` and `changePassword` uses `matches(...)`. `UserDetailsServiceImpl` loads the stored `passwordHash` for authentication. No custom encoding mismatch is indicated in code.

---

## 5) Verify existing `patient@bloodbridge.org` (read-only) — **do this first**

Run against the configured MySQL DB (`bloodbridge_db`, default) **read-only** (no SELECT of `password_hash` in shared output):

```sql
-- Patient demo account
SELECT id, email, role, account_status, linked_entity_id, created_at, updated_at
FROM bb_users
WHERE LOWER(email) = LOWER('patient@bloodbridge.org');

-- If a row exists, check linked patient
SELECT p.id, p.user_id, p.full_name, p.email, p.blood_group
FROM bb_patients p
WHERE p.user_id = <USER_ID_FROM_ABOVE>;
```

**Report (no secrets):** exists/missing, `role`, `account_status`, `linked_entity_id`, whether a matching `bb_patients` row exists for that `user_id`. Also optionally check the other four demo emails with the same pattern.

If `account_status != 'ACTIVE'`, that is a blocker independent of password (would need correction via approved admin workflow in general; for a dev demo account, a **dev-only, narrowly scoped** status correction to ACTIVE could be proposed separately — but this report focuses on password/login for the reported patient case).

---

## 6) Proposed safe development-only password recovery (preferred approaches)

### Preferred (no DB writes by me; uses app behavior)
**A. Authenticated self-change is not possible** for a locked-out user (cannot log in). **B. No admin “reset password for user” endpoint exists** in the codebase (only self `POST /api/auth/change-password` with current password). Therefore the cleanest in-app dev fix requires either:
- adding a **dev-only, config-gated** mechanism, or
- using a temporary dev script that runs with the app’s `PasswordEncoder` bean in a controlled way (not done here).

### Proposed mechanism (recommended, implement only after explicit approval)
Add a **new, clearly named, default-off** property, e.g.  
`app.seed.reset-demo-passwords=${APP_SEED_RESET_DEMO_PASSWORDS:false}` (or `app.dev.reset-demo-passwords`).

Behavior (when `app.seed.enabled == true` **and** the new flag is `true`):
- For **only** these emails: `admin@bloodbridge.org`, `patient@bloodbridge.org`, `hospital@bloodbridge.org`, `govbank@bloodbridge.org`, `privatebank@bloodbridge.org`:
  - If user exists: set `passwordHash = passwordEncoder.encode(demoPassword)`, set `accountStatus = ACTIVE` (to repair common dev drift), save.
  - Ensure linked demo entities are in the expected approved/active demo state where the existing `DataInitializer` logic already does so (hospital/blood bank APPROVED, patient linked) — **only for these demo records**, not others.
- Log a **warning-level** message like: “DEV ONLY: demo account passwords reset (emails listed in code). Disable APP_SEED_RESET_DEMO_PASSWORDS immediately after use.” (no passwords/hashes).
- After successful one-time use, operator sets the flag back to `false` (and ideally disables seed in non-dev contexts).

**Why this is safer than ad-hoc SQL:**
- Uses the same `PasswordEncoder` (BCrypt) as the app.
- Narrowly scoped to five known demo emails.
- Config-gated and easy to disable; clearly named as dev-only.
- Does not touch other accounts/roles/tables beyond those demo users and their existing linked demo entities as already managed by seed logic.

**Alternatives considered (not recommended as primary):**
- **Manual SQL UPDATE with a hand-crafted BCrypt hash:** error-prone and can break if encoder settings differ; easy to paste secrets accidentally. Avoid.
- **Delete demo rows and restart with seed enabled:** destructive to those rows (and any local data tied in unexpected ways); only acceptable in a throwaway dev DB if you explicitly choose it. Must be stated as destructive.

---

## 7) Restore access to Admin, Hospital, and Blood Bank dev accounts (without weakening rules)

- **Do not weaken registration/approval rules.** The fix is only to restore **demo account password/state** for the known seeded demo emails when in dev mode, using the mechanism above (or equivalent approved approach).
- **Admin (`admin@bloodbridge.org`):** if row exists but password wrong or status not ACTIVE (unexpected), the same dev-only reset can set password to `demoPassword` and `accountStatus = ACTIVE`. Admin login then works through normal auth (role ADMIN). No public admin registration created.
- **Hospital (`hospital@bloodbridge.org`):** reset password if needed; ensure `account_status = ACTIVE` and linked hospital has `verification_status = APPROVED` (seed logic already enforces APPROVED on creation; reset should preserve/restore to APPROVED for this demo account only). Normal hospital registration flow remains unchanged for real users.
- **Blood banks (`govbank@bloodbridge.org`, `privatebank@bloodbridge.org`):** same as hospital — reset password, ensure ACTIVE and linked bank APPROVED for these demo accounts only. Normal blood bank registration/approval unchanged.
- **Operational steps (implemented):**

**PowerShell (one-time reset), run from repo root:**
```powershell
# 1) Enable reset (one-time) and keep seed enabled; set demo password if you want a specific one
$env:APP_SEED_ENABLED = "true"
$env:APP_SEED_RESET_DEMO_PASSWORDS = "true"
# Optional: $env:APP_SEED_DEMO_PASSWORD = "demo123"  (default is demo123 if not set)

# 2) Start backend (from repo root)
cd blood-donation
.\mvnw.cmd spring-boot:run

# Watch logs for: "DEV ONLY: reset-demo-passwords is enabled..." (no passwords/hashes printed)
# After backend finishes startup/seed reset, stop it (Ctrl+C), then disable reset:

# 3) Disable reset for normal runs (in a new shell or after stop, set env before next start)
$env:APP_SEED_RESET_DEMO_PASSWORDS = "false"
# Then start normally, e.g.:
# cd blood-donation
# .\mvnw.cmd spring-boot:run
```

**Notes:**
- Use the same `APP_SEED_DEMO_PASSWORD` you will type in the login form (default `demo123`).
- Do **not** leave `APP_SEED_RESET_DEMO_PASSWORDS=true` enabled long-term.
- This resets only the five demo emails (`admin@bloodbridge.org`, `patient@bloodbridge.org`, `hospital@bloodbridge.org`, `govbank@bloodbridge.org`, `privatebank@bloodbridge.org`), sets them `ACTIVE`, and normalizes demo-linked hospital/blood-bank approvals to `APPROVED` where applicable. Other accounts are unchanged.

---

## 8) What was NOT done / safeguards

- No password hashes, plaintext passwords (beyond documented defaults), tokens, or secrets logged or written into reports.
- No changes to unrelated users/roles/accounts (reset applies only to the five demo emails).
- Authentication and role authorization behavior unchanged; only a dev-only, default-off reset path added.
- No database schema/import/migration changes.

## 9) Implementation status

**Option A implemented (with your approval):** added `app.seed.reset-demo-passwords` (env `APP_SEED_RESET_DEMO_PASSWORDS`, default `false`) and updated `DataInitializer` to reset passwords (via app `PasswordEncoder`) and set `ACTIVE` for the five demo emails, normalizing demo-linked hospital/blood bank approvals to `APPROVED` where applicable when enabled. Use the PowerShell steps in section 7 to run once, test, then disable the flag.