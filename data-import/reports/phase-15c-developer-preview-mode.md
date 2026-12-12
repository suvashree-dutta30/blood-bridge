# Phase 15C — Developer Preview Mode (Local Development)

**Date:** 2026-12-12  
**Status:** Implemented (frontend-only preview sessions + dev-gated UI). Backend tests and frontend build passing.

---

## 1) What was implemented

### Development-only gating
- Preview mode is available **only in Vite development builds** via `import.meta.env.DEV` (true when running `npm run dev`). Production builds (`npm run build`) do **not** expose the preview entry point because `DEV` is false.
- No new backend endpoint or config flag was added for preview; preview is a **frontend-only** convenience session layer.

### Auth/session changes (`src/context/AuthContext.jsx`, `src/context/authSession.js`)
- Added `previewSession` state separate from real authenticated `user` (stored in memory only; not written to `localStorage` as a real token session).
- `startPreviewSession(roleKey)` (only when `isDevPreviewEnabled`) creates a mock preview user for: `admin`, `patient`, `hospital`, `bloodbank` (with `isPreview: true`, preview labels, mock ids/fields such as `ownerId`/`bankId` suitable for existing mock components).
- `exitPreviewSession()` clears preview state.
- `useAuth()` now exposes: `user` (current = preview or real), `realUser`, `previewSession`, `isPreview`, `isDevPreviewEnabled`, `startPreviewSession`, `exitPreviewSession`, plus existing `login/logout/homeByRole`.
- Real login/logout behavior unchanged; logging in clears any preview session.

### Routing / protection (`src/App.jsx`)
- `ProtectedRoute` continues to require a current user (`previewSession` or real `user`) and matching `roleKey`. Preview users satisfy this for their chosen role.
- Added a persistent **Preview banner** at the top when `isPreview` is true: warns “DEVELOPER PREVIEW MODE — mock data only, no real database changes…” with **Exit Preview** (returns to `/login`).

### Login UI (`src/pages/Login.jsx`)
- When `isDevPreviewEnabled` is true, shows a **“Developer Preview (local only)”** panel with buttons: **Admin**, **Patient**, **Hospital**, **Blood Bank**. Each calls `startPreviewSession(roleKey)` and navigates to the corresponding dashboard (`/dashboard`, `/patient/dashboard`, `/hospital/dashboard`, `/bloodbank/dashboard`).
- Normal email/password login and registration links remain unchanged.

### Data behavior
- Dashboards continue to use existing mock data patterns (`useMockState()` / mock imports in admin overview) in practice. Preview sessions are designed so these components receive compatible `user` fields (e.g. `ownerId`, `bankId`, names). **Preview is clearly labeled** in the banner.
- `api.js` reads tokens from `localStorage` (`bloodbridge_user`). Starting preview clears real stored session and sets preview in memory only, so real Bearer tokens are not attached from a preview session. Public GET endpoints may still be reachable by the browser if called, but the primary app flows in dashboards use mock state; **no attempt was made to call protected mutating real-API flows from preview as a design goal** — preview is intended for exploring UI with mock data.

---

## 2) How to enable / disable

- **Enable (local development):** run the frontend with Vite dev server: `npm run dev` (from repo root). `import.meta.env.DEV` is true → “Developer Preview (local only)” appears on the login page and preview sessions can be started.
- **Disable:** any production build (`npm run build`) sets `DEV` false → preview UI is not rendered. Do **not** rely on preview in production; it is not part of production builds by design.
- **Exit preview at runtime:** click **Exit Preview** in the red banner (returns to `/login`, clears preview session).

No backend configuration is required for preview mode.

---

## 3) What works (verified by build/tests + code review)

- Frontend production build: **succeeds** (`npm run build`).
- Backend tests: **52 passed, 0 failures/skipped, BUILD SUCCESS** (`mvnw test` in `blood-donation`).
- Code paths:
  - Preview session creation for all four roles and navigation to correct dashboards.
  - `ProtectedRoute` allows preview sessions matching required roles.
  - Preview banner visible only when `isPreview` true with exit action.
  - Real login/registration routes and components unchanged structurally.

---

## 4) What remains incomplete / limitations

- **Not browser-verified in this session:** end-to-end click-through of all four dashboards in a running dev server (visual/layout checks, console errors) was not performed here; recommend manual smoke test with `npm run dev`.
- **Some dashboard components may still attempt real API calls** if invoked (depending on implementation). Preview is best used to explore mock-driven UI; treat any network calls as outside the “mock only” guarantee unless audited per component.
- **Role nuance:** Blood bank preview defaults to `government` style label in the preview user object; the app’s internal `bankType` is set for preview. UI should reflect preview labels/banners.
- **No persistence of preview session** across hard refresh beyond normal React state is not designed; refreshing may drop preview (expected). Use “Exit Preview” / re-enter from login in dev.

---

## 5) Security notes (honored)

- Preview is **dev-only** (`import.meta.env.DEV`) and not enabled in production builds.
- Does **not** change backend auth, BCrypt, role authorization rules, or registration requirements.
- Does **not** store preview as a real token session in `localStorage` for API auth.
- Real accounts/passwords/roles not modified by this feature.

---

## 6) Files changed (high level)

- `src/context/AuthContext.jsx` — preview session state/actions and derived `user`/`isPreview`.
- `src/context/authSession.js` — unchanged in behavior for real sessions (used as before).
- `src/App.jsx` — preview banner, `ProtectedRoute` uses current user from context.
- `src/pages/Login.jsx` — dev-only “Developer Preview” buttons.

---

## 7) Recommended manual verification (quick)

1. `npm run dev`, open login page → confirm “Developer Preview (local only)” section appears.
2. Click each of Admin/Patient/Hospital/Blood Bank → confirm correct dashboard loads and red preview banner shows with **Exit Preview**.
3. Click **Exit Preview** → returns to login.
4. Run `npm run build` and serve preview/build output → confirm preview section does **not** appear (production behavior).