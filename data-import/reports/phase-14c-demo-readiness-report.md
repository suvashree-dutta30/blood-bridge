# Phase 14C — Demo Readiness Report (Branding, Runtime Readiness, Security Review)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Scope:** Restore original blood-droplet branding where feasible, run build/tests, perform security review of prior auth error handling change, document runtime/login/browser verification status (no unverified claims).

---

## 1) Original branding — root cause and restoration

### What I inspected
- Git: `git log --oneline -10` shows only `9ba6bdf Initial commit: BloodBridge network` (single commit on `main`), so no prior commit history available to “restore from” a previous brand implementation.
- Files/assets:
  - `src/components/common/BrandLogo.jsx` (brand component used across app)
  - `public/favicon.svg` (blood-droplet mark, used by `index.html`)
  - `public/images/hands-blood-droplet.svg` (detailed droplet artwork)
  - `index.html` favicon link (`/favicon.svg`)

### Root cause (why the original droplet appeared “replaced”)
- `BrandLogo.jsx` rendered a **Lucide `Droplets` icon** inside a styled gradient box (replacing the original droplet artwork/mark in that component). The original droplet assets still existed in the repo (`favicon.svg`, `hands-blood-droplet.svg`), but the header/brand UI component no longer used them.

### Restoration applied (this phase)
- **Modified:** `src/components/common/BrandLogo.jsx`
  - Removed dependency on `lucide-react` `Droplets` for the brand mark.
  - Restored a **blood-droplet SVG mark** (inline, based on the droplet shape/style consistent with `public/favicon.svg`) inside the existing red gradient badge, preserving layout, sizes (`sm`/default), and text treatment (“BloodBridge”, “Care Network”) and the existing Nocturne dark/red theme.
  - Kept `light` prop behavior for text colors on dark backgrounds (e.g. footer/dashboard sidebar contexts as before).
- **Not changed (intentionally):** `public/favicon.svg`, `public/images/hands-blood-droplet.svg`, global theme/CSS tokens beyond what was necessary. No new logo artwork invented; restoration used existing droplet concept/assets already in the repo.

### Where branding appears (checked via code references)
`BrandLogo` is used in: `src/layouts/PublicLayout.jsx`, `src/layouts/DashboardLayout.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`, `src/pages/RoleAuth.jsx`, `src/pages/InstitutionalRegistration.jsx` (per `rg`/search results). Restoring `BrandLogo` updates these locations consistently.

**If the “original” meant the exact pre-change implementation:** not recoverable from git history (only initial commit). The restoration above returns a **blood-droplet mark** in the brand component using in-repo droplet artwork style; this is the closest recoverable restoration without inventing a new brand.

---

## 2) Frontend runtime check

### What was run (this environment)
- `npm run build` (repo root): **succeeded** (Vite 6.4.6, built in ~2.47s; output under `dist/`).
- **No `npm run dev` / backend start was executed here**, and **no browser was opened/inspected** by an automated browser tool in this session.

### Pages/screens to verify manually (recommended checklist) — **not executed here**
Per request, the following should be checked in a running environment (Spring Boot backend + Vite frontend, per project docs):
- Homepage
- Navigation
- Public hospital directory
- Public blood-bank directory
- Network map
- Desktop and mobile layouts
- Browser console for errors and failed API requests
- Confirm public pages browsable without login

**Status:** **Not verified in a live browser/API session in this report.** Do **not** claim browser verification was performed.

---

## 3) Login verification (safe)

- **Code inspection (done):** Login flows use real `POST /api/auth/login` via `Login.jsx` and `RoleAuth.jsx`; `AuthContext.normalizeAuthSession` enforces valid `accessToken` and role mapping to `HOME_BY_ROLE`; no demo autofill/mock shortcuts found in those files (searched for `demo123`, `demo@`, `autofill`). Logout clears session and best-effort revokes token.
- **Real browser login test:** **Not performed.**
- **Live MySQL / credential-based test:** **Not performed.** No credentials were requested, displayed, or recorded.  
- **If you need to test manually:** use an existing authorized account you control, via the running UI only. Do **not** share passwords in reports/chats. If testing requires credentials you prefer not to enter here, stop and follow safe manual steps:
  1. Start backend and frontend per project docs.
  2. Open the app in a browser, go to the appropriate login page, sign in with your own test account.
  3. Verify redirect matches role (admin/hospital/blood bank/patient) and that protected APIs include Bearer token (Network tab) without logging secrets.
  4. Verify logout clears session (local storage/session state) and protected routes behave correctly.

---

## 4) Security review (GlobalExceptionHandler change from Phase 14B)

**File reviewed:** `blood-donation/src/main/java/Blood/Donation/exception/GlobalExceptionHandler.java`

**Change summary (as applied):**
- `UnauthorizedAccessException` handled separately: response message is taken from `ex.getMessage()` when non-blank, passed through `safeMessage(...)` (truncates to 300 chars), otherwise falls back to `"Invalid credentials or session."`
- `BadCredentialsException` still returns generic `"Invalid credentials or session."`

**Findings:**
- **No stack traces / internal exception details leaked:** handler builds `ApiError` with controlled fields; unexpected exceptions are logged server-side and return a generic message.
- **No SQL/secrets exposure introduced by this change:** messages surfaced are only those set in application code (`UnauthorizedAccessException` usages in `AuthService`) such as incorrect credentials, inactive account, hospital/blood-bank not approved — these are user-actionable, non-sensitive operational messages.
- **Length capping (`safeMessage`)** reduces risk of oversized payloads; does not introduce sensitive data.
- **Forbidden/validation/conflict handlers unchanged** in behavior relevant to this review; they continue to avoid leaking internals in typical paths.

**Conclusion:** The change is **acceptable** for login UX (preserves useful pending/unapproved messaging) while **not** exposing stack traces, SQL details, or secrets through the reviewed paths. Continued care should be taken to only throw `UnauthorizedAccessException` with user-safe messages.

---

## 5) Files changed (this phase)

- `src/components/common/BrandLogo.jsx` — restored blood-droplet SVG mark (replaced Lucide `Droplets` icon usage in the brand component).
- `data-import/reports/phase-14c-demo-readiness-report.md` — this report (new).

**Not changed:** backend Java files in this phase (security review only), database/schema, imports, migrations, unrelated pages/branding beyond `BrandLogo.jsx`.

---

## 6) Remaining blockers

- **Live runtime + browser verification not done:** homepage/nav/public directories/network map, responsive layouts, console/network error review, and “public pages without login” confirmation require a running app + browser session.
- **Real login verification not done:** no browser login test and no live DB/account test performed; any login demo should be done manually with an authorized account you control.
- **Brand “original” exactness:** only initial git commit exists; restoration uses in-repo droplet artwork style in `BrandLogo.jsx` (not a byte-for-byte revert of a prior `BrandLogo.jsx` state that may have existed before). If a different original asset is required, approval is needed before adding/inventing new branding files.

---

## 7) Commands run and actual results

- `npm run build` (repo root): **success** (`✓ built in 2.47s`).
- `cd blood-donation; .\mvnw.cmd test`: **Tests run: 52, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS** (per Maven output captured 2026-12-12).

---

## Summary (concise)

- **Branding:** Root cause was `BrandLogo.jsx` using a Lucide icon instead of the repo’s droplet mark; restored a blood-droplet SVG mark in `BrandLogo.jsx` (keeps Nocturne theme/layout). Favicon/droplet assets remain in repo. No prior git history to revert from beyond initial commit.
- **Runtime/browser:** Build/tests pass; **no live browser or dev-server runtime verification performed**, so UI/console/network checks are **not verified** here.
- **Login:** No demo shortcuts found in inspected login/auth files; **no real browser/login or DB credential test performed** — manual safe testing instructions provided.
- **Security:** Reviewed `GlobalExceptionHandler` change (Phase 14B) — passes through only our controlled `UnauthorizedAccessException` messages via `safeMessage`; `BadCredentialsException` remains generic; no stack traces/SQL/secrets leaked by this change.
- **Files changed:** `src/components/common/BrandLogo.jsx`, this report.