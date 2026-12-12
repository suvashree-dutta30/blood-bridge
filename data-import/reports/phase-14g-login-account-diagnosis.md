# Phase 14G — Login Account Diagnosis (Read-only investigation)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Constraint reminder:** No accounts/passwords/roles/statuses changed; no DB writes; no secrets printed. This report contains **no passwords, no password hashes, no tokens**.

---

## 1) Intended email (required)

**The intended email used for the failing login was not provided in this conversation.**  
Per instructions: if the intended email is not known, **stop and ask the user to identify it privately** (never guess). 

**Action required from you (user):** privately tell me (via a secure channel you choose, not pasted into a public/shared log if you prefer) **which email address** you attempted to log in with. Once provided, I can perform **read-only** checks (see section 6) against the live MySQL database to verify existence, role, `account_status`, and institutional approval linkage — **without** printing any secrets.

---

## 2) Authentication service and exact login validation logic (inspected)

**Endpoint:** `POST /api/auth/login` (`AuthController.login`) → `AuthService.login(LoginRequest email, password)`.

**Validation flow (in order):**
1. `normaliseEmail(request.email())`: if null → `InvalidRequestException("Email is required.")`; else `trim().toLowerCase(Locale.ROOT)`.
2. `authenticationManager.authenticate(UsernamePasswordAuthenticationToken(normaliseEmail(email), password))`.
   - Implemented via Spring Security + `UserDetailsServiceImpl.loadUserByUsername(email)` using `userRepository.findByEmailIgnoreCase(email)`. If not found → `UsernameNotFoundException("No account for that email")`. UserDetails built with stored `passwordHash`, authorities from `user.role.getAuthority()`, `disabled = !user.canLogin()` (`canLogin()` = `accountStatus == ACTIVE`).
   - Password checked by `PasswordEncoder` (BCrypt) against stored hash.
   - On any `AuthenticationException` (e.g. bad credentials, user not found in that path), `AuthService` catches and throws **`UnauthorizedAccessException("Incorrect email or password.")`**.
3. Reload user by `userRepository.findByEmailIgnoreCase(request.email())`; if absent → throws **`UnauthorizedAccessException("Incorrect email or password.")`** (defensive).
4. If `!user.canLogin()` (`accountStatus != ACTIVE`) → throws **`UnauthorizedAccessException("This account is not active yet. Wait for administrator approval.")`**.
5. **Institutional extra checks (after account can log in):**
   - If role is `HOSPITAL`: looks up hospital by `user.id` via `hospitalRepository.findByUserId(user.id)`. If missing OR `hospital.verificationStatus != APPROVED` → throws **`UnauthorizedAccessException("This hospital account is not approved yet.")`**.
   - If role is a blood bank (`Role.isBloodBank()` true for `GOVERNMENT_BLOOD_BANK`, `PRIVATE_BLOOD_BANK`): looks up blood bank by `user.id` via `bloodBankRepository.findByUserId(user.id)`. If missing OR `bloodBank.verificationStatus != APPROVED` → throws **`UnauthorizedAccessException("This blood-bank account is not approved yet.")`**.
6. On success: generates opaque token, stores SHA-256 hash in `bb_auth_tokens`, returns `LoginResponse(accessToken, tokenType="Bearer", expiresInSeconds = tokenTtlHours*3600, userDto)`.

**Error mapping (GlobalExceptionHandler, after Phase 14B change):**
- `UnauthorizedAccessException` → HTTP 401, JSON message is the exception message when non-blank (sanitized/length-capped). So the three messages above are returned as-is in those cases.
- `BadCredentialsException` (if thrown directly) → generic `"Invalid credentials or session."` (not the typical path because `AuthService` converts auth failures to `UnauthorizedAccessException("Incorrect email or password.")`).
- Frontend (`Login.jsx` / `RoleAuth.jsx`) shows: if message contains `"not active yet"` or `"not approved yet"` → pending/approval UI message; **otherwise** (including `"Incorrect email or password."`) shows **“Credentials do not match an authorized account.”**

**Conclusion about the reported symptom:** “Credentials do not match an authorized account.” means the API returned **401 with message `"Incorrect email or password."`** (or equivalent non-pending string) in the normal flow — i.e. either **no matching account for that email (case-insensitive)**, or **password does not match** the stored BCrypt hash, or authentication failed in that converted path.

---

## 3) BCrypt password verification configuration (no secrets inspected)

- `SecurityConfig.passwordEncoder()` returns `new BCryptPasswordEncoder()` (default strength 10). Passwords are encoded on registration/password change via `passwordEncoder.encode(...)` and verified via `passwordEncoder.matches(...)` in `AuthService.changePassword` and implicitly by Spring Security’s `DaoAuthenticationProvider` using the same `PasswordEncoder` bean.
- **No passwords or password hashes were viewed or logged** in this investigation.

---

## 4) Demo seed / initialization behavior (`DataInitializer`)

- Enabled when `app.seed.enabled=true` (default in `application.properties`). Uses `app.seed.demo-password` (default `demo123` if env not set).
- On startup (if enabled), for each demo email it **looks up by email (case-insensitive)** via `userRepository.findByEmailIgnoreCase(...)`. If **not found**, it **creates** a new user with BCrypt-hashed demo password and sets `accountStatus = ACTIVE` (and creates/links related patient/hospital/blood bank records as coded). If **found**, it **does not change the password or status** in the shown logic (it only ensures linked entities/seed data in some branches) — **it does not reset existing accounts** to demo credentials based on this code.
- Demo emails referenced in code: `admin@bloodbridge.org`, `patient@bloodbridge.org`, `hospital@bloodbridge.org`, `govbank@bloodbridge.org`, `privatebank@bloodbridge.org`.

**Risk note (non-destructive observation):** If `app.seed.enabled=true` and the DB was empty or those rows were missing, seed could have created those accounts with the configured demo password. If the database already contains accounts you created/expect, seed does **not** overwrite their passwords per the inspected code. **This does not prove your account’s state** — only DB inspection of the specific email can.

---

## 5) Frontend login request format (inspected)

- `Login.jsx` and `RoleAuth.jsx` POST JSON to `${API_BASE_URL}/api/auth/login` with body `{ email: <trimmed>, password: <value> }` (headers include `Content-Type: application/json`). No extra fields required by `LoginRequest` (`email`, `password`).
- Email is trimmed client-side before send; backend normalizes to trim + lowercase. No role is sent in the generic login request (role-portal pages may enforce role after response, but the API call is the same endpoint).

---

## 6) What must be checked in the database (read-only) — **pending your email**

Once you privately provide the **intended login email**, run **read-only** queries (examples; do **not** modify data):

1. **Does the email exist?** (case-insensitive)
   - `SELECT id, email, role, account_status, linked_entity_id, created_at, updated_at FROM bb_users WHERE LOWER(email) = LOWER('<the-email-you-provide>');`
2. **If a row exists, report (do not print secrets):** `role`, `account_status`, `linked_entity_id`, timestamps. Also note whether `canLogin()` is true only when `account_status = 'ACTIVE'`.
3. **If role is `HOSPITAL`**, verify linked hospital approval:
   - `SELECT h.id, h.verification_status, h.user_id FROM bb_hospitals h WHERE h.user_id = <user.id>;` (expect `verification_status = 'APPROVED'` for login to succeed beyond auth).
4. **If role is `GOVERNMENT_BLOOD_BANK` or `PRIVATE_BLOOD_BANK`**, verify linked bank approval:
   - `SELECT b.id, b.verification_status, b.user_id, b.ownership_type FROM bb_blood_banks b WHERE b.user_id = <user.id>;` (expect `verification_status = 'APPROVED'`).
5. **If no row exists:** the backend will return “Incorrect email or password.” for that email attempt — fix is to use the correct registered email (or register if appropriate). **Do not create accounts here.**

**Important:** Even if the row is `ACTIVE` and institution `APPROVED`, login still fails with “Incorrect email or password.” if the password is wrong for that BCrypt hash. Password correctness cannot be verified without the plaintext (never stored) — only by attempting login with the correct password you hold, or by using an authorized password-reset/change flow if your product provides one (not performed here).

---

## 7) Verified root cause (based on current evidence)

- **Most likely explanation of the observed message** (“Credentials do not match an authorized account.”): the backend responded **401** with **`"Incorrect email or password."`**. That means either (**A**) there is **no `bb_users` row** matching the entered email (case-insensitive), or (**B**) the **password does not match** the stored BCrypt hash for that account.
- **Secondary possibilities (would show different messages if they occurred)**, but the reported message rules them out as the *shown* message: `account_status != ACTIVE` would yield “This account is not active yet…”; HOSPITAL/BLOOD_BANK with unapproved/missing linked institution would yield “…not approved yet…” (frontend shows pending UI). Your report states the message shown is the generic one, so those are **not** the current symptom unless the message changed.
- **Without the intended email and without querying the DB, the exact account state (existence/role/status/linkage) is not verified.**

---

## 8) Safe next steps (no changes)

1. **Privately provide the login email you used** (do not post passwords). I will then run **read-only** queries and report: exists yes/no, role, `account_status`, linked entity approval status (if institutional) — **without** secrets.
2. If the email **does not exist**: confirm the correct registered email or use the proper registration flow (out of scope to create accounts for you here).
3. If the email **exists** but password is wrong: you must use the correct password. If forgotten, use any approved password reset/change mechanism your system provides (not implemented/changed here). **Do not ask me to reset passwords.**
4. If the email exists, is `ACTIVE`, and for institutional roles the linked hospital/blood bank is **not APPROVED** (or missing), login will be rejected with an approval message — that is expected security behavior; resolution requires administrator approval of that institution/account through the normal admin workflow (not done here).
5. Keep `app.seed.enabled` in mind only as context (it does not reset existing users’ passwords per inspected code); do not toggle it to “fix” logins by creating unexpected accounts in production-like DBs without understanding consequences.

---

## 9) What was not done

- No database queries executed against your MySQL in this step because the **intended email was not provided** and I will not guess.
- No passwords, hashes, tokens, or secrets viewed or printed.
- No accounts created/updated/deleted; no roles/statuses changed; no migrations/imports run.
- No authentication weakened.