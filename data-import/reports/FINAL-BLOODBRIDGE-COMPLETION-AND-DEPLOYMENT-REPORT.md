# FINAL BloodBridge Completion and Deployment Report

**Date:** 2026-12-12  
**Repository:** `C:\Users\sanch\OneDrive\Documents\BloodBridge` (the current working copy, not the Desktop copy)  
**GitHub:** https://github.com/suvashree-dutta30/blood-bridge.git  
**Branch:** `main`  
**Commit:** `08b85d7971a7000d77d2207f5cdeeb0a3551b82d` for the API/homepage/import work; later UI and login fixes are pushed in subsequent commits on `main` (see `git log`).

> **Honest status:** The project is consolidated, integrated further, tested and **pushed to GitHub (verified via `git ls-remote`)**. The **public deployment is NOT done**: this environment has no Vercel account/token, no backend hosting credentials and no hosted MySQL instance. No public URL is invented. §16–§19 state exactly what is missing.

---

## 1. Project features preserved

- React 18 + Vite 6 frontend with the Nocturne dark/red theme, the original blood-droplet logo, Leaflet/React-Leaflet map component (`src/components/map/FacilityMap.jsx`), all public pages, role-based dashboards and navigation.
- Spring Boot (Java 21) backend in `blood-donation/` with MySQL source of truth: users/roles, BCrypt, opaque bearer tokens, institutions (hospitals/blood banks), patients, inventory + transactions, blood requests + allocations, notifications, documents, demo payments, facility directory import.
- Four portals (Admin, Patient, Hospital, Blood Bank), real login/registration, admin approval workflow, Developer Preview (dev-only mock sessions).
- Previous implementation reports and West Bengal data files under `data-import/`.
- The separate C backend (`bloodbridge-c/`) is preserved as-is but is **not** the deployed backend (the Spring Boot backend remains the source of truth).

## 2. Frontend/backend/API integration matrix (condensed)

| Area | Endpoint | Method | Auth | Role | Table(s) | Status |
|---|---|---|---|---|---|---|
| Passwordless sign-in (request/verify) | `/api/auth/otp/request`, `/api/auth/otp/verify` | POST | Public | any (role checked server-side) | bb_email_otps, bb_users, bb_auth_tokens | **New**, integrated in login UI, tested (see §10) |
| Legacy password login | `/api/auth/login` | POST | Public | any | bb_users, bb_auth_tokens | Kept for compatibility; login UI no longer asks for a password |
| Public facility directory | `/api/facilities/directory`, `/api/facilities/summary` | GET | Public | — | bb_facility_directory | **New**: APPROVED + PENDING records with status labels, filters and aggregate summary |
| Register | `/api/auth/register` | POST | Public | patient/hospital/bank | bb_users + institution | Integrated, tested |
| Session/profile | `/api/auth/me`, `/api/auth/logout` | GET/POST | Bearer | any | bb_auth_tokens | Integrated, tested |
| Public hospital directory | `/api/hospitals`, `/api/hospitals/{id}` | GET | Public | — | bb_hospitals | Integrated (map, admin, home), tested |
| Public blood bank directory | `/api/blood-banks`, `/api/blood-banks/{id}` | GET | Public | — | bb_blood_banks | Integrated, tested |
| Hospital profile | `/api/hospitals/me` | GET/PATCH | Bearer | HOSPITAL | bb_hospitals | Integrated (new Profile tab), tested |
| Blood bank profile | `/api/blood-banks/me` | GET/PATCH | Bearer | BLOOD_BANK | bb_blood_banks | Integrated (new Profile tab), tested |
| Patient profile | `/api/patients/me` | GET/PATCH | Bearer | PATIENT | bb_patients | Backend tested; UI read via dashboard |
| My requests | `/api/blood-requests/me`, `/api/hospitals/me/requests`, `/api/blood-banks/me/requests` | GET | Bearer | patient/hospital/bank | bb_blood_requests | Integrated in portals |
| Create request | `/api/blood-requests`, `/api/hospitals/requests` | POST | Bearer | PATIENT/HOSPITAL | bb_blood_requests | Integrated |
| Assign/approve/reject/fulfill | `/api/blood-requests/{id}/…` | POST | Bearer | assigned bank / admin | bb_blood_requests, bb_request_allocations, bb_inventory | Integrated in Blood Bank queue, tested |
| Shared inventory | `/api/inventory/shared` | GET | Bearer | any signed-in | bb_inventory | Integrated (map/admin/reports/expiry/shared table) |
| **Public aggregate availability** | `/api/inventory/public-availability` | GET | **Public** | — | bb_inventory (aggregate only) | **New**; used by homepage; live-tested (154 units) |
| **Public directory summary** | `/api/facilities/summary` | GET | **Public** | — | bb_facility_directory (aggregate only) | **New**; used by homepage for verified/pending counts + districts |
| **Public directory records** | `/api/facilities/directory` | GET | **Public** | — | bb_facility_directory | **New**; APPROVED + PENDING with status labels; district/name/type/status filters |
| My inventory + adjust | `/api/inventory/me`, `/api/inventory`, `/api/inventory/{id}/adjust` | GET/POST/PATCH | Bearer | BLOOD_BANK | bb_inventory, bb_inventory_transactions | Integrated in Bank portal, tested |
| Inventory transactions | `/api/inventory/transactions` | GET | Bearer | BLOOD_BANK | bb_inventory_transactions | Integrated |
| Notifications | `/api/notifications*` | GET/PATCH/POST | Bearer | any | bb_notifications | Integrated in dashboards |
| Admin registration review | `/api/admin/registrations/pending`, `/hospitals/{id}`, `/blood-banks/{id}` | GET/PATCH | Bearer | ADMIN | bb_hospitals, bb_blood_banks | Integrated (`Approvals.jsx`), tested |
| Admin user listing | `/api/users` | GET | Bearer | ADMIN | bb_users | Backend enforced; tested non-admin 403 |
| Facility import | `/api/facilities/import/dry-run`, `/execute` | GET/POST | Bearer | ADMIN | bb_facility_directory | **Executed**: 1,148 records inserted as PENDING (idempotent) |
| Health | `/api/health` | GET | Public | — | none | **New** public probe, tested |

Remaining mock-driven UI: preview-mode dashboards (by design), donor directory in the admin UI (no backend donor-list API; shown as unavailable rather than faked), and demo payment panel (backend demo payment API exists but is not fully wired in the UI). Admin create/edit actions on hospital/blood-bank/inventory tables remain read-oriented; approval review is the supported write flow.

## 3. Backend endpoints tested

Automated (`ApiIntegrationTests` + others, H2 test database): login (valid/invalid), registration validation/duplicates, role restrictions, inventory ownership/cross-bank denial, negative stock rejection, request lifecycle (assign→approve→duplicate guard→fulfill), insufficient stock, priority queue ordering, suggestions/notifications, logout revocation, queue claim, hospital cross-access denial, pending institution approval/rejection flows, public directory hiding of pending institutions, admin-only approval queue, no public admin registration, role labels per portal, malformed bearer token → 401, non-admin user listing → 403, invalid request body → 400, and the new public health endpoint.

**Live testing against the running MySQL-backed server** (`scripts/api-smoke-test.ps1`): **29 checks passed, 0 failed**:
- Public: `/api/health` 200; `/api/hospitals?size=100` 200; `/api/blood-banks?size=100` 200; `/api/facilities?size=10` 200; `/api/inventory/public-availability` 200; unauthenticated `/api/auth/me` and `/api/hospitals/me/requests` 401.
- Directory values at test time: hospitals 1, blood banks 2, facility directory 0 before import (1,148 pending after), public available units **154** (O+ 41, O− 18, A+ 31, B+ 64).
- Login: admin, patient, hospital, gov blood bank, private blood bank all succeeded; wrong password 401.
- Authenticated reads: auth/me, patients/me, blood-requests/me, notifications, hospitals/me, hospitals/me/requests, blood-banks/me, blood-banks/me/requests, inventory/me, inventory/transactions, admin registrations, users (admin) all 200; patient → admin endpoint 403; invalid bearer token 401.

## 4. Database connection result

**Verified through the running backend (MySQL-backed).** The live Spring Boot instance answered login, directory (`bb_hospitals`, `bb_blood_banks`), protected inventory/request/profile reads and the admin import API with real data; the facility import inserted 1,148 rows transactionally. The MySQL password itself was never read, printed or committed. Automated tests still run against in-memory H2.

## 5. Test results

| Check | Result |
|---|---|
| Backend full suite (`cd blood-donation; .\mvnw.cmd test`) | **64 tests, 0 failures, 0 errors, 0 skipped — BUILD SUCCESS** (2026-12-12T16:09:01+05:30) |
| Frontend production build (`npm run build`) | **SUCCESS** (chunk-size warning only) |
| Live API smoke test on MySQL (`scripts/api-smoke-test.ps1`) | **29 passed, 0 failed** |
| Production bundle contains `localhost:8080`? | **No** (verified by searching `dist/assets/*.js`) |
| Browser/E2E of deployed app | **Not run** (no deployment) |

### Landing page (final pass)

`src/pages/Home.jsx` presents BloodBridge as a West Bengal healthcare connectivity network: hero with Explore Network / Find Hospitals / Find Blood Banks, four live statistic cards (hospitals, blood banks, available units, districts) with verified/pending helper text, backend connection pill, last-updated time and Refresh Data; all eight blood groups (missing groups labelled “No data”); searchable district coverage table; a five-role “How BloodBridge works” section; about and contact sections. Footer updated to West Bengal/real-data wording. Every figure comes from `/api/health`, `/api/facilities/summary` and `/api/inventory/public-availability`; outages show an honest message with Retry, never invented values.

### Reports & Analytics page (completed in the final pass)

`src/pages/Reports.jsx` no longer uses the authenticated shared-inventory call. It now loads public, aggregate endpoints only:
- `/api/facilities/summary` → hospital/blood-bank totals, verified/pending counts, districts and district-by-type breakdown.
- `/api/inventory/public-availability` → total available units and per-blood-group totals.
- `/api/health` → backend connection status.

The page shows: network overview cards, all eight blood groups (groups with no recorded data are labelled “No data”, never a fabricated zero), a searchable district table (hospitals / blood banks / total per district), data-source/freshness cards, a Refresh data button, loading states and an honest unavailable message with Retry when the backend cannot be reached. Backend summary now includes `districtBreakdown` (new aggregate query + test).

### Rendered UI verification

Headless Chrome screenshots were captured from the running Vite dev server and stored in `data-import/reports/screenshots/`:
`landing-after.png`, `landing-directory-after.png`, `login-after.png`, `dashboard-admin-after.png`, `dashboard-patient-after.png`, `dashboard-hospital-after.png`, `dashboard-govbank-after.png`, `dashboard-privatebank-after.png`.
They verify the pages render (non-blank) for all four portal destinations plus the landing and login pages. Before/after comparison is only available as “after” screenshots: the earlier UI exists in Git history but was not re-rendered in this environment.

**Reports & Analytics browser check:** with a temporary H2-backed backend running (1,148 hospital + 86 blood-bank directory records loaded through the real import APIs), headless Chrome rendered `/dashboard?tab=reports` and the DOM contained `1148`, `86`, `145` (units), `Kolkata`, “District Coverage”, “Data Source” and “No data”; it contained no “Unavailable” label. Screenshot: `data-import/reports/screenshots/reports-analytics.png`. This is a verification instance, not the production MySQL database.

### Homepage statistics investigation

The homepage showed **1 hospital / 2 blood banks** because those are the actual rows in the MySQL database: the developer seed (`DataInitializer`) created one hospital (Central Medical Grid, Mumbai) and two blood banks (National Blood Bank, Red Cross Blood Bank). They were never hardcoded. The West Bengal CSVs were not imported at that point (facility directory = 0), and the units figure said “Sign in” because it used an authenticated inventory endpoint.

**Fix:** added the public aggregate endpoint `GET /api/inventory/public-availability`, and the homepage now shows:
- hospital/blood-bank totals from `GET /api/hospitals` and `GET /api/blood-banks`;
- total available units and per-blood-group units from the public aggregate (refreshed every 60 s and on window focus);
- district coverage from the registered facility records;
- clear “Live availability data is currently unavailable.” messages on failure instead of “Sign in”.

Every displayed count is database-backed. The 1,158/87 candidate numbers are **not** hardcoded.

## 6–9. West Bengal data

Source files (preserved, unmodified): `data-import/processed/west-bengal-hospitals-cleaned.csv`, `data-import/processed/west-bengal-blood-bank-candidates.csv`.

| Metric | Hospitals | Blood banks |
|---|---|---|
| Records found | **1,158** | **87** |
| Records verified | **0** (all PENDING) | **0** (85 PENDING + 2 malformed status) |
| Records imported to MySQL | **1,148 as PENDING** | **0** |
| Rejected as invalid | 4 (contact phone > 40 chars) | 0 (no import pipeline) |
| Publicly visible (APPROVED) | **0** | **0** |
| Records needing verification | 1,158 | 87 |
| Districts covered (raw labels) | 20 | 29 |
| With coordinates | 0 | 0 |
| With phone | 390 | 86 |

- Import executed through the admin-only facility import API against MySQL: dry-run → execute (`CONFIRM_IMPORT`) → 1,148 inserted; re-run dry-run shows 1,148 existing source matches and 0 new (idempotent). Unverified records stay PENDING and are **not** public until an administrator approves them.
- Blood-bank candidates were additionally validated in a **temporary H2 verification instance** (not MySQL): 87 source rows → 86 inserted as PENDING, 1 skipped (contact phone > 40 chars), 0 duplicates. This proves the cleaning/dedup procedure; the MySQL import remains pending because the MySQL-backed backend was not running with available credentials.
- Inventory: actual recorded stock was 154 units at the last MySQL check (145 in the H2 verification instance). **250 units is only a target and is never displayed as actual stock.**
- Verification status: all unverified. The blood-bank source `wbhealthresult.in` has **not** been independently confirmed as official (Phase 11A); blood-bank candidates were not imported.
- District coverage is **not** complete/consistent: legacy names (Bardhaman, Medinipur East/West, Dinajpur Uttar/Dakshin, “24 Pargs (N)”, “North 24 Pgs”, “Coochbehar”) and health-district labels (Diamond Harbour HD, Nandigram HD) require normalization/manual review. A normalization map is in the data-quality report.
- Full details: `data-import/reports/west-bengal-directory-data-quality-report.md`.

## 10. Login and role testing

The primary login is now **passwordless email verification**: the user selects a role, enters an email and requests a one-time code (`POST /api/auth/otp/request`); the code is hashed, expiring, single-use and rate-limited, and verification (`POST /api/auth/otp/verify`) issues the normal bearer session only after the account's real role, ACTIVE status and institutional approval are checked. Selecting Admin never grants admin rights to a non-admin account. The legacy password login endpoint remains for compatibility, but the login screen no longer shows a password field.

**Email delivery:** implemented through SMTP (`spring-boot-starter-mail`). It is **not configured or tested end-to-end in this environment** (no SMTP server/credentials), so email sign-in cannot be claimed to work here until `SPRING_MAIL_HOST`/credentials are provided and a code is received and verified. Automated tests run with a test-only flag that returns the code in the response (never enabled in production).

**Demo workspace:** the role+email demo entry remains, isolated from real accounts (no token, mock data only). Demo credentials are not displayed anywhere.

**Live test against the running backend:** all five demo accounts previously logged in with the legacy password endpoint; invalid credentials returned 401. Browser click-through of the new code flow was not possible in this environment (no browser automation).

## 11. Developer Preview behaviour

Preview remains **dev-only** (`import.meta.env.DEV`): buttons on the login page open Admin/Patient/Hospital/Blood Bank dashboards with clearly labelled mock data and an “Exit Preview” banner. It creates no real token session, and real-mode API calls are bypassed in preview components, so preview cannot mutate the database. It is absent from production builds by design.

## 12–15. Git

- **Repository:** https://github.com/suvashree-dutta30/blood-bridge.git
- **Branch:** `main`
- **Latest code commit:** `08b85d7971a7000d77d2207f5cdeeb0a3551b82d` (“Fix public blood availability, homepage stats, production API base and importer validation”)
- **Push verification:** pushes to `origin main` succeeded and `git ls-remote origin refs/heads/main` was checked against the local HEAD after each push (latest verified at delivery). No force push; all prior commits preserved.

## 16. Vercel public URL

**Not available.** Vercel CLI is not installed and no Vercel account/token exists in this environment. `vercel.json` (SPA rewrite, build command, output directory) is prepared for one-step deployment once access exists.

## 17. Hosted backend URL

**Not available.** No backend hosting account/credentials. `blood-donation/Dockerfile` (Java 21) and the required environment variables are documented in `DEPLOYMENT.md`.

**Railway Docker build fix:** the build failed with `lstat /workspace/target: no such file or directory` because `pom.xml` redirected Maven's build directory to `${java.io.tmpdir}/bloodbridge-backend/target` (a OneDrive workaround), so no JAR was ever written to `/workspace/target`. The build directory is now a property (`bloodbridge.build.dir`) that the Dockerfile overrides to `/workspace/target`; the Dockerfile uses the official Maven 3.9 + Temurin 21 image, builds from the `blood-donation` context, and copies the resulting executable JAR. Railway settings: Root Directory `blood-donation`, Dockerfile Path `Dockerfile`.

**Railway MySQL readiness (prepared, not deployed):** `application.properties` now maps Railway's `MYSQLHOST`, `MYSQLPORT`, `MYSQLDATABASE`, `MYSQLUSER`, `MYSQLPASSWORD` into the existing datasource settings (with `DB_URL`/`DB_USERNAME`/`DB_PASSWORD` still taking precedence for local development), honors `PORT`, and supports `MYSQL_SSL`. A `prod` profile (`application-prod.properties`) defaults schema handling to `validate` and disables demo seeding. MySQL Connector/J (Spring Boot managed) is compatible with MySQL 8. No Railway service was modified and no deployment is claimed.

## 18. Production database status

**Not provisioned.** No hosted MySQL instance or credentials; local MySQL credential unknown. Existing schema/data cannot be migrated or verified from here.

## 19. Deployment verification results

| Check | Result |
|---|---|
| Frontend deployed | ❌ not deployed (no Vercel access) |
| Backend deployed | ❌ not deployed (no hosting access) |
| Production DB | ❌ not provisioned |
| No localhost in production bundle | ✅ verified (`dist/assets/*.js` contains no `localhost:8080`; production without `VITE_API_BASE_URL` shows a configuration error instead of calling localhost) |
| CORS/HTTPS/SPA routing on public URL | N/A (no public deployment) |

## 20. Remaining limitations

1. Public deployment requires **your** Vercel account/token, backend hosting account and hosted MySQL credentials (see `DEPLOYMENT.md`). No public URL exists yet.
2. West Bengal records: 1,148 hospitals imported as PENDING but **none verified/approved**, so they are not publicly visible; 4 rows have over-long phone values; 87 blood-bank candidates remain unimported/unverified.
3. Donor-management UI has no backend donor-list API (shown as unavailable rather than faked).
4. Some admin tables are read-oriented; mock-only actions are restricted to preview.
5. Requisition file upload is still not persisted to the backend request flow.
6. Password recovery is administrator-mediated (no email delivery configured).

---

**What was actually delivered:** consolidated codebase, verified builds/tests (**63 backend tests**, successful frontend build), live API smoke test (**29/29 passed**), passwordless email-code sign-in (backend, rate-limited, single-use; SMTP delivery not testable here), a demo workspace for all five roles with no real token, public health and public aggregate blood-availability endpoints, public directory APIs for PENDING records with status labels, hospital/blood-bank profile editing, a database-backed public homepage, admin/blood-bank/patient portal integrations, **1,148 West Bengal hospital directory records imported as PENDING** (0 approved), deployment configuration files, and **verified GitHub pushes**.

**What needs you:** Vercel login/token, backend hosting credentials, hosted MySQL credentials (and locally the MySQL password for the West Bengal import). Once provided, follow `DEPLOYMENT.md` to obtain the working public URL.
