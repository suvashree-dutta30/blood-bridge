# Phase 14D — Live Application Smoke Test Report

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Scope:** Attempted live start of backend (8080) and frontend (5173), HTTP-level checks, and documentation of what was/was not verified. No database changes, no account changes, no credential collection.

---

## 1) Services — startup attempts and configuration (inspected)

- **Backend (Spring Boot):** `blood-donation/pom.xml` (Spring Boot 4.2.0, Java 21). Config: `blood-donation/src/main/resources/application.properties`
  - `server.port=8080`
  - MySQL: `jdbc:mysql://localhost:3306/bloodbridge_db?...` with `${DB_USERNAME:root}`, `${DB_PASSWORD:}` (empty by default). `ddl-auto=update`.
  - CORS allows `http://localhost:5173`, `http://localhost:4173`, etc.
- **Frontend (Vite + React):** root `package.json` scripts `dev` / `build` / `preview`; `vite.config.js` sets server watch ignore only (default port **5173**).
- **Attempted start:**
  - Backend: `cd blood-donation; .\mvnw.cmd spring-boot:run` — **failed to start successfully** due to database connectivity/authentication (see below).
  - Frontend: `npm run dev` — started **Vite dev server on http://localhost:5174** (port **5173 was in use**), reported ready.

---

## 2) Backend status (exact issue)

From backend startup logs (captured during `spring-boot:run`):
- Application began startup (Tomcat initializing on port 8080 context) but **failed during Hibernate/JDBC initialization**.
- **Key error:** `com.zaxxer.hikari.HikariDataSource : HikariPool-1 - Starting...` followed by  
  `SQLState: 28000` / `Access denied for user 'root'@'localhost' (using password: NO)`  
  and Hibernate warnings: “Could not obtain connection to query JDBC database metadata…” (connection/auth failure).

**Conclusion:** **Backend did not become a healthy API server on port 8080** in this environment because **MySQL was not available/authenticated** for the default configuration (`DB_PASSWORD` unset). **No database configuration was changed.** No imports/migrations/schema changes performed.

**HTTP probe:** `curl.exe` to `http://localhost:8080/api/auth/login` returned no HTTP status body in the quick check (connection not usable) — consistent with backend not listening/ready.

---

## 3) Frontend status (HTTP-level checks)

- **Dev server:** `http://localhost:5174/` (Vite). **Responding (HTTP 200)** for index page (HTML shell served).
- **Favicon:** `http://localhost:5174/favicon.svg` — **HTTP 200** (blood-droplet favicon asset served).
- **SPA routing / public pages:** Not fully browser-tested. All routes typically serve the SPA shell in Vite dev; actual rendering of Homepage, Navigation, Hospital/Blood-bank directory pages, Network map, Login/Register requires a **real browser** run (JS execution, API calls). **Not performed here.**

---

## 4) Public pages / branding / auth — verification status

### What was checked (limited)
- Frontend dev server reachable at `http://localhost:5174/` (HTTP 200).
- `index.html` shell contains expected title/metadata and loads `/src/main.jsx` (from fetched HTML). Favicon SVG returns 200.
- **Branding code state (from Phase 14C):** `src/components/common/BrandLogo.jsx` uses a restored blood-droplet SVG mark (no Lucide Droplets icon). This is the code that would render in the UI; **visual confirmation in browser was not done** in this session.

### What was NOT checked (and must not be claimed)
- **Real browser verification** of: Homepage, Navigation bar/logo appearance, Hospital directory, Blood-bank directory, Network map, Login page, Registration page.
- **Desktop/mobile layout** in a browser.
- **Browser console errors / failed network requests** (beyond noting backend is down → API calls would fail).
- **Public browsing without login** in a live browser session (cannot assert without manual/browser test).

### Authentication
- **Not tested.** Backend is unavailable; no login attempts made against a running backend. No credentials requested, printed, or stored. Role redirects not tested.

---

## 5) Browser health (attempted)

- **Not performed** as a real browser inspection (no browser automation used to open pages and read console/network).  
- **Observed indirectly:** frontend static shell serves; backend APIs unreachable due to DB/startup failure — any UI that calls `/api/*` would show network/API errors in a real browser. **No JS console capture available.**

---

## 6) Fixes applied in this phase

- **None.** No code/config/DB changes were made. This phase was limited to attempting startup, HTTP probes, and reporting.

---

## 7) Restrictions compliance

- No database imports, migrations, schema changes, or account modifications performed.
- No authentication weakened.
- No redesign/features added.
- Backend remained the Java Spring Boot app (not switched).
- MySQL unavailability reported; **no modifications** attempted.

---

## 8) Summary (distinguishing live verification vs code inspection)

- **Code inspection (reliable):** Branding fix is present in `BrandLogo.jsx` (droplet SVG mark). Frontend build/tests passed earlier; Vite dev server starts on an alternate port when 5173 busy.
- **Live/HTTP checks (limited):** Frontend dev server responds on `http://localhost:5174/` (200), favicon 200. Backend **did not start** on 8080 due to MySQL auth/connection failure (`root` with no password / DB not accessible as configured). No successful API calls possible until MySQL/backend are fixed.
- **Not verified (must be done manually):** Visual branding in browser, all listed public pages, map/directory behavior, login/registration UI flows, console errors, responsive layouts, and any authenticated flows.

---

## 9) Recommended manual next steps (no changes made here)

1. Provision/configure MySQL locally (or set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`) so the backend can start on 8080.
2. Start backend (`cd blood-donation; .\mvnw.cmd spring-boot:run`), confirm it listens on 8080 and health of `/api/...` endpoints as appropriate.
3. Start frontend (`npm run dev`) and open the reported URL (e.g. `http://localhost:5174`) in a browser to verify: homepage, nav + droplet logo, public hospital/blood-bank directories, network map, login/register pages, console/network health, and desktop/mobile layouts.
4. If login is tested, use an **existing authorized** account only; do not record credentials.