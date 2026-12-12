# Phase 15A — Demo Login Failure Diagnosis (Read-only)

**Date:** 2026-12-12  
**Scope:** Diagnose why demo logins fail with “Credentials do not match an authorized account.”  
**Constraints honored:** No password/hash/token/secret output; no DB/account/config changes; no auth weakening.

---

## 1) Demo account emails and password source (from code) — no secrets printed

From `blood-donation/src/main/java/Blood/Donation/config/DataInitializer.java` (`account(...)` calls in `run()`):
- `admin@bloodbridge.org` (role `ADMIN`, full name set in code)
- `patient@bloodbridge.org` (role `PATIENT`, full name set in code)
- `hospital@bloodbridge.org` (role `HOSPITAL`, full name set in code)
- `govbank@bloodbridge.org` (role `GOVERNMENT_BLOOD_BANK`, full name set in code)
- `privatebank@bloodbridge.org` (role `PRIVATE_BLOOD_BANK`, full name set in code)

**Password source (code):** `@Value("${app.seed.demo-password}") private String demoPassword;` used as `passwordEncoder.encode(demoPassword)` when **creating** a new user row.  
**Default in `application.properties`:** `app.seed.demo-password=${APP_SEED_DEMO_PASSWORD:demo123}` → default is **`demo123`** if `APP_SEED_DEMO_PASSWORD` is not set.

**Important behavior (from code):** `account(email, role, fullName)` does `userRepository.findByEmailIgnoreCase(email).orElseGet(...)` and **only encodes/sets password when creating a new user**. If the user **already exists**, the method returns the existing entity **without changing `passwordHash` or `accountStatus`** (beyond what may happen elsewhere). So seeding does **not** “fix” passwords for pre-existing rows.

---

## 2) `app.seed.enabled` in the currently running backend

- In `blood-donation/src/main/resources/application.properties`: `app.seed.enabled=${APP_SEED_ENABLED:true}` (default **true** when env var unset).
- `DataInitializer` is annotated `@ConditionalOnProperty(prefix="app.seed", name="enabled", havingValue="true")`, so it runs only when resolved to true.
- **This diagnosis was performed without attaching to a running backend JVM process output in this session.** Whether the backend instance you are hitting had `APP_SEED_ENABLED` true at startup is **not verified here** except by file default.  
  **To verify (read-only observation):** check backend startup logs for the line similar to `Seed check complete. Demo accounts use BCrypt-hashed password from configuration.` (emitted in `DataInitializer.run()` after processing). Absence suggests either seed disabled or initializer did not run in that context.

---

## 3) Verify whether demo accounts exist (read-only SQL) — **run manually with DB access**

Connect to the MySQL database configured by the backend (default from `application.properties`: host `localhost`, port `3306`, database `bloodbridge_db`, user `root` unless overridden). Run **read-only** queries only.

```sql
-- 1) List demo emails and key fields (no password/hash)
SELECT id, email, role, account_status, linked_entity_id, created_at, updated_at
FROM bb_users
WHERE LOWER(email) IN (
  'admin@bloodbridge.org',
  'patient@bloodbridge.org',
  'hospital@bloodbridge.org',
  'govbank@bloodbridge.org',
  'privatebank@bloodbridge.org'
)
ORDER BY email;
```

For any **missing** email above, report **Missing** (no row). For **exists**, record: `role`, `account_status`, `linked_entity_id`.

**Institution linkage (if applicable), read-only:**
```sql
-- Hospital for hospital@bloodbridge.org user (use the id returned above)
SELECT h.id, h.user_id, h.verification_status, h.name
FROM bb_hospitals h
WHERE h.user_id = <HOSPITAL_USER_ID>;

-- Blood banks for gov/private demo users
SELECT b.id, b.user_id, b.ownership_type, b.verification_status, b.name
FROM bb_blood_banks b
WHERE b.user_id IN (<GOV_USER_ID>, <PRIVATE_USER_ID>);
```

**Do not** run `SELECT password_hash` or print any secret columns in shared reports.

---

## 4) Expected vs what to report (per account)

For each of the five emails, report only:
- **Exists or missing**
- **Role** (from `bb_users.role`)
- **Account status** (`account_status`)
- **Linked institution status, if applicable:**
  - `hospital@bloodbridge.org`: hospital row presence and `verification_status` (seed sets APPROVED). Login requires account ACTIVE and linked hospital APPROVED.
  - `govbank@bloodbridge.org` / `privatebank@bloodbridge.org`: blood bank row presence and `verification_status` (seed sets APPROVED). Login requires account ACTIVE and linked blood bank APPROVED.
  - `admin@bloodbridge.org`, `patient@bloodbridge.org`: note “not applicable” for institutional approval beyond normal account rules (patient is typically ACTIVE in seed; admin ACTIVE).

---

## 5) DataInitializer skips existing accounts (passwords not updated)

As coded, if a user row already exists for that email, the initializer **returns it unchanged** in the `account(...)` helper path and does not re-encode the demo password into `password_hash`. Therefore:
- A DB that was initialized earlier with a **different** demo password, or manually edited, or created outside seed expectations, will **keep the old hash**.
- Running the app again with seed enabled will **not** “fix” a wrong password for an existing demo email row.

This is a common cause of “wrong password” even when the email and role look right.

---

## 6) BCrypt and email normalization (verified in code)

- **PasswordEncoder:** `SecurityConfig.passwordEncoder()` returns `BCryptPasswordEncoder()` (default strength). Auth uses Spring Security `DaoAuthenticationProvider` path via `AuthenticationManager` + `UserDetailsServiceImpl` (loads by `findByEmailIgnoreCase`, sets `passwordHash`, `disabled` if `!user.canLogin()`). `AuthService.login` also re-checks account/institution rules and returns controlled `UnauthorizedAccessException` messages; `GlobalExceptionHandler` maps unauthorized cases to HTTP 401 with messages (Phase 14B behavior) so frontend shows “Credentials do not match an authorized account.” for “Incorrect email or password.” style outcomes.
- **Email normalization:** `AuthService.normaliseEmail` trims and lowercases (`Locale.ROOT`). `UserDetailsServiceImpl` uses `findByEmailIgnoreCase`. Frontend sends trimmed email in JSON. So matching is effectively case-insensitive by email string.
- **Institutional login gates (relevant if accounts exist):** HOSPITAL requires linked hospital `verification_status == APPROVED`; blood banks require linked bank `verification_status == APPROVED`. If those are missing or not APPROVED, login is rejected with approval messages (frontend would show pending/approval UI) — but the reported symptom is the **generic** “Credentials do not match an authorized account.”, which matches **incorrect email or incorrect password** in the current handler flow. Still, verify DB state to be sure (wrong status could coincide with other issues, but symptom text points to credential mismatch path).

---

## 7) Backend logs (what to look for) — no secrets

When a login fails with bad credentials in the normal Spring Security path, logs may include authentication/authorization messages at DEBUG/INFO depending on configuration. **Do not copy passwords, tokens, or full Authorization headers into reports.** Look for:
- Lines around the failed POST to `/api/auth/login` (timestamp correlation).
- Messages from `UserDetailsServiceImpl`/Spring Security indicating user not found or bad credentials (class names vary by version).
- Application logs showing `UnauthorizedAccessException` handling is not necessary if Spring translates first; focus on whether the request reached authentication.

In this workspace there were no `*.log` files found under `blood-donation/` by a quick search; if logging is console-only, capture console output at the time of attempt (redacted).

---

## 8) Why login likely fails (most probable causes) and safest correction

**Most probable causes (in order):**
1. **Wrong password in use vs stored hash.** You may be typing `demo123` but the DB row was created earlier with a different `app.seed.demo-password` (or manually set). Since seeding does **not** overwrite existing users’ passwords, the stored hash remains the old one. **This matches “Credentials do not match an authorized account.”**
2. **Demo accounts do not exist** in the current `bloodbridge_db` (e.g. seed never ran, ran with `APP_SEED_ENABLED=false`, or DB was reset/replaced). Backend would return “Incorrect email or password.” for unknown emails in practice via the same generic frontend message path.
3. **Seed ran but with different `APP_SEED_DEMO_PASSWORD`** than what you are entering now.
4. **Less common:** email typo/case is fine in transport but you tested a different address; institutional accounts exist but also password wrong (still gives generic credential message in the observed symptom).

**Safest corrections (choose the least invasive, no secrets in docs):**
- **If accounts are missing:** start backend with `APP_SEED_ENABLED=true` (and desired `APP_SEED_DEMO_PASSWORD`, or leave default `demo123`) against an **empty or intended** dev DB **before** any manual edits, then try login with that password. **Do not** create accounts manually unless you follow the same BCrypt rules via the app.
- **If accounts exist but password is wrong (most common after prior runs):** the correct fix is to **set the password to a known value using a supported application mechanism** (e.g. an admin/reset flow if one exists) or to run a **one-off, controlled password reset through application code** in a dev-only context. **Do not** reset passwords by manually inserting hashes you did not generate via the app’s `PasswordEncoder`, and **do not** ask to embed secrets here. If no safe in-app reset exists, the minimal safe dev step is to delete/recreate those specific demo rows **only** in a disposable dev DB and re-run seed — **this is a DB change** and must be done only by you with full awareness; this report does **not** instruct doing it now.
- **If `app.seed.enabled` was false in the running backend:** enable it for dev and restart (demo rows won’t be created retroactively for already-missing cases except on a fresh start context depending on timing; easiest is to ensure DB state matches intent, then restart with seed enabled).
- **Verify institutional linkage for hospital/blood bank demo emails** using the read-only SQL above; if missing/unapproved, that can also block login later with different messages — but current symptom points to credential mismatch first.

---

## 9) What was NOT done

- No database queries executed from this environment (no MySQL client/credentials used here).
- No backend log file inspection beyond absence of repo log files.
- No passwords, hashes, tokens, or secrets read or printed.
- No changes to code, config, database, or accounts.

---

## 10) Recommended immediate next steps (for you)

1. Confirm the backend you tested was started with the expected env (`APP_SEED_ENABLED`, `APP_SEED_DEMO_PASSWORD` if set). Check startup logs for “Seed check complete…”.
2. Run the read-only SQL in §3 against `bloodbridge_db` and report back **only**: per email exists/missing, role, account_status, linked institution verification status (no secrets). I can then pinpoint the exact cause.
3. If accounts exist but you don’t know the password that matches the stored hash, the safest path is a dev DB reset of just those demo rows followed by starting the app with seed enabled (destructive to those rows only) — decide carefully; alternatively implement/use a proper password reset flow.