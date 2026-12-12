# Phase 20 — Comprehensive Backend Security and Integration Testing (Report)

**Date:** 2026-12-12  
**Repo:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Status:** Targeted test coverage added; full backend suite and frontend production build verified.

---

## 1) Scope and constraints honored

- **Inspected existing tests/reports first:** Reviewed Phase 16–19 reports and `ApiIntegrationTests`, `BloodDonationApplicationTests`, `UtilityTests`, `HospitalDirectoryImport*Tests`, `FacilityDirectoryTests`.
- **No weakening of auth/authorization:** Tests assert existing 401/403 and validation behavior; no security rules relaxed.
- **No destructive DB/schema changes, no real record deletions.** Tests use Spring `@SpringBootTest` with H2 test configuration and seeded demo data.
- **No C backend switch.**
- **Frontend:** No UI changes in this phase; preview/mock-only behavior unchanged.

---

## 2) Existing coverage (observed)

`ApiIntegrationTests` already covered (among others):
- Unauthenticated requests → JSON 401
- Registration validation and non-exposure of password fields; duplicate email conflict
- Login returns token/profile basics; role labels for all portal roles; invalid credentials → 401
- Role rules and inventory ownership (e.g. patient cannot add inventory; cross-bank adjust forbidden); shared inventory hides clinical note
- Negative stock adjustment rejected
- Request lifecycle: assign → approve → duplicate approve rejected → fulfill
- Insufficient stock on approve returns conflict with message
- Priority queue ordering behavior
- Suggestions/notifications endpoints availability
- Logout revokes token
- Claim queue behavior (emergency priority)
- Hospital isolation: another hospital cannot read another hospital’s request; pending institution login blocked until approved/rejected flows as tested
- Public directory read behavior and admin registration approval/rejection flows (with notifications/admin checks)
- Institution registration validation cases (district/password confirmation) and rejection of public admin registration
- Non-admin blocked from admin pending queue (in that flow)

`UtilityTests`: token hashing determinism/safety; haversine helper behavior.

---

## 3) Tests added in this phase

Added to `blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java`:

1. **`malformedBearerTokenIsRejected`** — `GET /api/auth/me` with `Authorization: Bearer not-a-real-token` → **401**.
2. **`nonAdminCannotListUsers`** — Patient token calling `GET /api/users` → **403**.
3. **`invalidBloodRequestSubmissionIsRejected`** — Patient submits `POST /api/blood-requests` missing required `bloodGroup` → **400**.

These align with Phase 20 goals around invalid/expired-style token handling (malformed token), role-based restrictions (non-admin listing users), and request validation rejection.

---

## 4) Verification results

### Backend (full suite)
- Command: `cd blood-donation; .\mvnw.cmd test`
- **Result:** **Tests run: 55, Failures: 0, Errors: 0, Skipped: 0 — BUILD SUCCESS** (finished 2026-12-12T13:07:55+05:30, ~22.8s).  
  Test classes include (among others): `ApiIntegrationTests` (expanded), `HospitalDirectoryImportTests`, `FacilityDirectoryTests`, `UtilityTests`, `BloodDonationApplicationTests`, `HospitalDirectoryImportRollbackTests` (per Maven summary context).

### Frontend
- Command: `npm run build`
- **Result:** **SUCCESS** (Vite production build completed; chunk-size warning only, no build failure).

---

## 5) Coverage notes vs Phase 20 checklist (high level)

- **Authentication:** Covered include unauthenticated → 401, invalid login credentials → 401, malformed bearer token → 401, logout revocation → 401, role labels returned, pending institution cannot log in until approved (existing). Explicit **expired token** test not added (would require time manipulation/short TTL test setup); treated as a limitation.
- **Patient:** Covered patient login/profile read patterns in existing tests; added invalid request body rejection. Explicit test that patient cannot read another patient’s private record by id was **not** added in this phase (depends on endpoint exposure/authorization rules) — see limitations.
- **Hospital:** Covered cross-hospital request read denial in existing test; ownership/permission patterns partially covered indirectly elsewhere. Deeper “cannot modify another hospital protected info” tests not exhaustively added.
- **Blood Bank:** Covered cross-bank inventory adjust forbidden, negative stock, insufficient stock on approve, request lifecycle including approve/reject/fulfill paths in existing tests. Inventory transaction recording is exercised indirectly through flows; explicit assertions on transaction rows could be expanded later.
- **Admin:** Covered non-admin forbidden on admin queue and on `/api/users`; admin approve/reject flows covered in existing tests.
- **Data integrity:** Covered negative stock, invalid request payload (400), duplicate approve rejection, insufficient stock conflict; broader validation matrix (e.g. all invalid blood groups/quantities/expiry edge cases) not fully enumerated in new tests.
- **Frontend:** No changes; verified production build still succeeds. Manual verification of loading/empty/error states in UI was not re-run in this automated pass.

---

## 6) Remaining limitations

- No automated test for **expired** JWT (requires controlled clock/token TTL test strategy).
- Limited explicit tests for **patient-to-patient data isolation** beyond existing flows (depends on which endpoints are exposed).
- No new backend tests added for every hospital/blood-bank edge case listed in the full Phase 20 bullet list (e.g. exhaustive “cannot modify another hospital’s protected information” matrix) due to scope/time; existing suite plus three focused additions improve coverage.
- Frontend behavior (loading/empty/error) and preview non-mutation guarantees rely on prior implementation + manual QA; not re-verified by browser automation in this phase.

---

## 7) Files changed (Phase 20)

- `blood-donation/src/test/java/Blood/Donation/ApiIntegrationTests.java` — added three tests: malformed bearer token rejection, non-admin cannot list users, invalid blood request body rejected.
- `data-import/reports/phase-20-security-and-integration-testing.md` — this report.

No production source changes.

---

## 8) Run instructions (local)

### Backend tests
```powershell
cd blood-donation
.\mvnw.cmd test
```

### Frontend production build
```powershell
npm install
npm run build
```

---

## 9) Recommended next steps

1. Add a focused test for **expired token** behavior (e.g. very short TTL in test profile or time-mocking approach consistent with project style).
2. Add explicit **patient data isolation** tests (e.g. patient A cannot fetch patient B’s `/api/patients/{id}` if applicable, or cannot read others’ requests beyond existing hospital case).
3. Expand blood bank request permission tests for **assign/accept** edge cases (wrong bank, already assigned states) if not already covered elsewhere.
4. Consider contract/integration tests asserting inventory **transaction records** are created for adjust/approve/fulfill paths.