# BloodBridge — Frontend Blank Screen Repair

**Status:** COMPLETED  
**Scope:** Smallest safe React hook correction; no redesign or unrelated rebuild  

## 1. Exact browser error

```text
NetworkMap.jsx:84:24
Invalid hook call.
Cannot read properties of null (reading 'useMemo')
```

The completely blank page was caused by a React hook being called where no component is rendering.

## 2. Root cause

In `src/pages/NetworkMap.jsx`, `useMemo` was called at **module scope**:

```js
const DEMO_DISTRICTS = useMemo(
  () => [
    ...new Set(DEMO_FACILITIES.map((f) => f.city).filter(Boolean)),
  ],
  [],
);
```

React hooks may only be called from a React function component or a custom hook during render. `DEMO_DISTRICTS` is created when the module is imported, before `NetworkMap` renders; at that time React's hook dispatcher is `null`, so reading `useMemo` from React fails and prevents the application from rendering.

This was **not** a React/ReactDOM version mismatch:

- `package.json` declares `react` `^18.3.1` and `react-dom` `^18.3.1`.
- Installed `node_modules/react/package.json`: **React 18.3.1**.
- Installed `node_modules/react-dom/package.json`: **ReactDOM 18.3.1**.
- `npm ls react react-dom`: **React 18.3.1, ReactDOM 18.3.1, deduped, no conflicts**.
- No nested/duplicate React installation was found.
- No package upgrade or package-file change was needed.
- React 18 setup preserved.

Other `useState`, `useEffect`, and `useMemo` calls in `NetworkMap` are inside `export default function NetworkMap()` at component top level, not inside nested callbacks, loops, conditions, or event handlers. Required child components/functions inspected; no further invalid hook placement was found.

## 3. Smallest safe correction

Changed only the module-level derivation from a hook to ordinary JavaScript array construction:

```js
const DEMO_DISTRICTS = [
  ...new Set(DEMO_FACILITIES.map((f) => f.city).filter(Boolean)),
];
```

No hook call is made at module scope. The existing component-level `useMemo` calls remain for `activeDistricts` and `filteredFacilities`. `DEMO_DISTRICTS` was already unused; it was not necessary to remove it or alter any feature. `useMemo` remains imported because it is used inside `NetworkMap`.

No component was replaced; no route, layout, map, marker, popup, filter, search, API, authentication, facility, demo fallback, styling, feature, backend, schema, or data handling was removed or redesigned.

## 4. Changed files

### Application

- `src/pages/NetworkMap.jsx` — replaced module-scope `useMemo(...)` with plain array construction.

### Report

- `data-import/reports/frontend-blank-screen-repair-report.md`

### Not changed

- No React components redesigned or rebuilt.
- No `FacilityMap.jsx`, `Home`, `App`, routes, services, contexts, layouts, CSS, assets, or other frontend source changed.
- No `package.json`, `package-lock.json`, `node_modules`, Vite config, or dependency version changed.
- No Java backend files changed.
- No MySQL data/schema changed.
- No original/cleaned/processed/rejected CSV files changed.
- No unrelated pre-existing working-tree changes reverted, overwritten, staged, committed, or cleaned.

## 5. Build verification

```powershell
npm run build
```

**Result: PASS**

```text
vite v6.4.6 building for production...
✓ 1669 modules transformed.
✓ built in 3.48s (final verification; earlier successful build took 8.52s)
```

Build output includes JS/CSS and no build error. A final build can be rerun with the same command.

## 6. Vite development server

```powershell
npm run dev -- --host 127.0.0.1 --port 5173
```

Vite started successfully:

```text
VITE v6.4.6 ready
Local: http://127.0.0.1:5173/
```

## 7. Runtime verification

Used installed Chrome headless + Chrome DevTools Protocol; **nothing was installed**. Runtime exceptions, console errors, rendered DOM, Leaflet DOM, markers, filters, search, homepage, and `/map` were checked. No browser screenshot was required.

### Homepage `/`

- **PASS** rendered `root` content.
- **PASS** page title `BloodBridge — The Blood Supply Network`.
- **PASS** `BloodBridge` content.
- **PASS** no `Invalid hook call`.
- **PASS** no `Cannot read properties of null (reading 'useMemo')`.
- **PASS** no `Runtime.exceptionThrown`.
- **PASS** no React console error.
- Page rendered homepage hero, navigation, network sections, and footer.
- Page was not blank/black.

### Map `/map`

- **PASS** rendered `root` content.
- **PASS** `Network Facility Map`.
- **PASS** `.leaflet-container`.
- **PASS** **5** `.leaflet-marker-icon` markers in demo state.
- **PASS** `Facility type`, `District`, `Search facility name`.
- **PASS** `All facilities`, `Hospitals only`, `Blood banks only`.
- **PASS** `All districts` + district options.
- **PASS** map zoom controls.
- **PASS** no invalid-hook runtime exception.
- **PASS** no invalid-hook console error.
- **PASS** no `Runtime.exceptionThrown`.
- **PASS** demo fallback shown because live backend data is unavailable.
- **PASS** initial `Demo Facilities = 5`, `Hospitals = 3`, `Blood Banks = 2`, `Region = West Bengal`.
- **PASS** map `Login to access network directory`, facility list, markers/filters rendered.

### Existing map functionality checks

- Search query `Kolkata Medical College Hospital`:
  - query accepted;
  - **Demo Facilities 5 → 1**;
  - **marker count 5 → 1**;
  - matching `Kolkata Medical College Hospital (Demo)` remains;
  - `Hospitals = 1`, `Blood Banks = 0`.
- Facility type buttons `Hospitals only`, `Blood banks only`, `All facilities` rendered.
- District dropdown rendered with `Kolkata`, `Barasat`, `Howrah`, `Krishnanagar`, `Alipore`.
- `FacilityMap` source retains `Marker`, `Popup`, `TileLayer`, `MapContainer`, address/city/state/contact/email popup content, facility type, marker validation, and `hospital` / `bloodbank` rendering.
- Filtering/search logic in `NetworkMap` remains unchanged.
- Backend `fetchHospitals`, `fetchBloodBanks`, `mapHospitalToFacility`, `mapBloodBankToFacility`, `getToken`, `useAuth`, `Link`, `FacilityMap` integration remains unchanged.
- No existing feature was removed.

## 8. Remaining issues / limitations

1. **Unauthenticated backend `401`, non-blocking.** On `/map`, `GET http://localhost:8080/api/hospitals?size=100` and `GET http://localhost:8080/api/blood-banks?size=100` returned HTTP `401` because no authenticated session was supplied. The component catches this and renders clearly labelled demo facilities. Homepage also has unauthenticated requests but renders. No login was created, no role changed, no backend restriction removed.
2. **No invalid-hook error remains.** No runtime exception was captured on `/` or `/map`.
3. **No live backend facility data tested.** Runtime verification used rendered + searchable demo fallback; no ADMIN/user login or backend data insertion was performed.
4. **OSM tile imagery not independently checked.** Leaflet container, markers, controls, popup components, and interaction were checked; external OpenStreetMap tile image loading was not used to infer application rendering.
5. **Source-observed existing `Retry`, separate/unmodified.** On `apiError === 'network'`, `Retry` resets `loading`, `apiError`, and `apiLoaded`, but `load()` is inside a `useEffect(..., [])`, so it is not explicitly called again. This was not changed because it is unrelated to the invalid-hook blank-screen repair; it was not falsely reported as tested/fixed.
6. **Build chunk-size / deprecation warnings.** No frontend build failure. Backend tests were not rerun because no backend file changed. No test failure caused by this repair.

## 9. Source integrity

- `git diff` reviewed for `src/pages/NetworkMap.jsx`; no package, backend, CSV, database, or unrelated source edits made.
- No CSV file edited; no backend Java edited; no React redesign.
- No `CONFIRM_IMPORT`, import execution, database operation, account/role operation, schema change, or Phase 10E.7/Phase 11.
- Temporary Chrome DevTools test script/profile and browser test scaffolding are outside repository and removed/no repository impact.
- Unrelated pre-existing working-tree changes remain untouched.

## Final stop

**STOP after frontend repair.** No unrelated work started.
