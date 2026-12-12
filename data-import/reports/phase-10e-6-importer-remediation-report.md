# Phase 10E.6 — Safe Hospital Importer Remediation

**Status:** COMPLETED — importer remediation and testing only; **no import executed**  
**Date:** 11-12-2026  
**Project root:** `C:\Users\sanch\OneDrive\Documents\BloodBridge`  
**Backend:** `blood-donation`  
**Database verified read-only:** `bloodbridge_db`, actual **MySQL 8.0.17**, not H2 for real-state verification  

## 1. Objective and result

The existing `HospitalDirectoryImportService` has been remediated so it can represent explicitly reviewed Phase 10E.4 per-record duplicate decisions **without weakening existing protections**.

Only records reviewed as `DISTINCT_FACILITIES` can bypass the generic `POSSIBLE_DUPLICATE` check. They remain subject to invalid-record checks, source-ID checks, exact-duplicate checks, database duplicate checks, hospital-only checks, transactional safety, reviewed exclusions, `PENDING`, NULL-field, and authorization rules.

Results on the actual `data-import/processed/west-bengal-hospitals-cleaned.csv`, **1,158 records**, using an explicitly mocked empty repository to reproduce a clean baseline:

- `DISTINCT_FACILITIES`: **6 preserved as eligible**, subject to all other checks
- `CONFIRMED_DUPLICATE`: **1 excluded**
- `LIKELY_DUPLICATE`: **1 excluded pending human resolution**
- `NEEDS_MANUAL_VERIFICATION`: **2 excluded pending verification**
- `totalRecords`: **1,158**
- `newRecordsEligible` / `finalProposedImportSet.size`: **1,151**
- `invalidRecords`: **0**
- `insertedRecords`: **0**
- `existingSourceIdMatches`: **0**
- `exactDuplicates`: **0**
- `possibleDuplicates`: **0**
- `otherDuplicateMatches`: **0**
- `existingDatabaseMatches`: **0**
- **No dry-run writes**

No record was imported into MySQL or H2 outside the project’s automated transactional tests, which use test-only in-memory H2. No real-MySQL dry-run was called in Phase 10E.6; real MySQL was checked read-only. No source or cleaned hospital record was added, removed, merged, changed, approved, or invented.

## 2. Required reading

Read and inspected:

- `data-import/reports/phase-10e-4-duplicate-review-report.md`
- `data-import/reports/phase-10e-4-duplicate-candidates.csv`
- `data-import/reports/phase-10e-5-hospital-import-report.md`
- `data-import/reports/phase-10e-1-hospital-import-plan.md`
- `blood-donation/src/main/java/Blood/Donation/service/HospitalDirectoryImportService.java`
- `blood-donation/src/main/java/Blood/Donation/dto/FacilityDirectoryImportDtos.java`
- `blood-donation/src/main/java/Blood/Donation/controller/FacilityDirectoryImportController.java`
- `blood-donation/src/test/java/Blood/Donation/HospitalDirectoryImportTests.java`
- `blood-donation/src/main/java/Blood/Donation/repository/FacilityDirectoryRepository.java`
- `blood-donation/src/main/java/Blood/Donation/entity/FacilityDirectory.java`

Phase 10E.3 and Phase 10E.4 are **COMPLETED**. Phase 10E.5 stopped before actual import because this remediation was required. No Phase 10E.7 was started.

## 3. Exact review classifications and source IDs

Source IDs below come from `phase-10e-4-duplicate-candidates.csv`; none were guessed. `source_record_ids` in Phase 10E.4 lists both records in each candidate. `duplicate_source_record_id` identifies the later/duplicate member reviewed against `primary_source_record_id`.

### `CONFIRMED_DUPLICATE` — 1 candidate

**Candidate 7:** `AMRI Hospitals, Saltlake Annexe`

- Source record IDs in candidate: **`31619`, `31635`**
- `primary_source_record_id`: **`31619`**
- `duplicate_source_record_id` / confirmed duplicate member: **`31635`**
- Policy effect: **`31635` remains excluded.** `31619` is not automatically blocked merely because another member exists, but it must still pass all independent checks.
- No conflicting `pincode`, phone, website, contact, or other metadata is merged or silently corrected.
- No record is deleted or automatically retained; retention choice for contradictory metadata requires separate human approval.

### `LIKELY_DUPLICATE` — 1 candidate

**Candidate 6:** `Belle Vue Clinic`

- Source record IDs in candidate: **`31400`, `31624`**
- `primary_source_record_id`: **`31400`**
- `duplicate_source_record_id`: **`31624`**
- Policy effect: **both `31400` and `31624` are excluded pending human resolution.**
- No automatic choice between the shorter address, `Formerly Loudon Street`, fuller phone list, email, website, punctuation, or other contradictions.
- No merge or metadata copy.

### `NEEDS_MANUAL_VERIFICATION` — 2 candidates

**Candidate 1:** `Katwa Nursing Home`

- Source record IDs: **`31020`, `31021`**
- Primary: **`31020`**
- Duplicate-side trigger ID: **`31021`**
- Both are **excluded pending verification.**

**Candidate 3:** `Eve Land Nursing Home`

- Source record IDs: **`30986`, `31088`**
- Primary: **`30986`**
- Duplicate-side trigger ID: **`31088`**
- Both are **excluded pending verification.**

No address spelling, `More`/`Nore`, locality, pincode, or other conflict is silently corrected.

### `DISTINCT_FACILITIES` — 6 candidates

| Candidate | Hospital name | Source record IDs | Reviewed duplicate-side source ID now eligible past only `POSSIBLE_DUPLICATE` |
|---:|---|---|---|
| 2 | Dreamland Nursing Home | `31014`, `31025` | `31025` |
| 4 | Speed Age Hospital | `31588`, `31602` | `31602` |
| 5 | Vasan Eye Care Hospital | `31480`, `31615` | `31615` |
| 8 | Central Nursing Home | `31818`, `31837` | `31837` |
| 9 | The Apollo Clinic | `31424`, `31896` | `31896` |
| 10 | Vasan Eye Care Hospital | `31480`, `31897` | `31897` |

**Exactly six `DISTINCT_FACILITIES` trigger source IDs:** `31025`, `31602`, `31615`, `31837`, `31896`, `31897`.

The full Vasan Eye Care Hospital group has **three** source records (`31480`, `31615`, `31897`); both later distinct records are retained independently, not merged. They must not be excluded merely because they share a hospital name, and they may not bypass exact, source-ID, invalid, existing-DB, or reviewed-exclusion checks.

### Reviewed-exclusion source IDs

At minimum, the policy blocks `31635`, `31400`, `31624`, `31020`, `31021`, `30986`, `31088`. It also loads full `source_record_ids` from each reviewed candidate for audit, but it does **not** block `DISTINCT_FACILITIES`; for `CONFIRMED_DUPLICATE`, it blocks `duplicate_source_record_id`, not automatically `primary_source_record_id`.

### Final proposed import set

Actual cleaned-source dry-run reconstruction produced **1,151** `finalProposedImportSet` source IDs. No list of inserted IDs is claimed: `insertedRecords=0`, real `bb_facility_directory=0`. The report output `finalProposedImportSet` contains exactly `newRecordsEligible` source IDs.

**Count reconciliation against raw Phase 10E.3 (1,148 raw eligible + 1 exact + 9 possible + 0 invalid + 0 existing = 1,158):**

```text
1,148
+ 6   DISTINCT_FACILITIES no longer blocked solely by POSSIBLE_DUPLICATE
- 1   LIKELY_DUPLICATE removes previously raw-eligible first member
- 2   NEEDS_MANUAL_VERIFICATION removes two previously raw-eligible first members
= 1,151 reviewed proposed imports
```

`CONFIRMED_DUPLICATE` removes no additional raw-eligible member: its duplicate member was already not proposed; its retained member remains subject to all checks. Current `exactDuplicates`, `possibleDuplicates`, `otherDuplicateMatches`, `existingDatabaseMatches`, and `invalidRecords` are zero **in the clean mocked test** because confirmed/likely/unresolved cases are separately classified as reviewed exclusions and `DISTINCT_FACILITIES` conflicts are rescued. This does not remove checks; it changes classification/reporting on the reviewed 10.

**Hospital-only exclusions:** no `BLOOD_BANK`, `BLOOD_BANK_CANDIDATE`, non-`HOSPITAL`, wrong-`data_source`, invalid, or other records can reach `saveAndFlush`.  
**Six manual-review records:** remain excluded; verified no source-ID/name overlap with cleaned source; separate review CSV unchanged.  
**87 unverified blood-bank candidates:** remain excluded; verified no source-ID/name overlap; separate source unchanged; not read by importer.

## 4. Importer changes

### New `DuplicateReviewPolicy.java`

Created `blood-donation/src/main/java/Blood/Donation/service/DuplicateReviewPolicy.java`.

Features:

- Reads `data-import/reports/phase-10e-4-duplicate-candidates.csv` by default.
- Accepts explicit per-record `candidate_number`, `candidate_category`, `primary_source_record_id`, `duplicate_source_record_id`, `source_record_ids`, `recommendation`, `reason`.
- Recognizes exactly `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `DISTINCT_FACILITIES`, `NEEDS_MANUAL_VERIFICATION`.
- **Fails closed** on blank, invalid, lowercase/unknown recommendations, missing columns, missing review CSV, malformed required values, duplicate reviewed trigger IDs, and duplicate-source-ID collisions.
- Does not infer or guess source IDs.
- Builds `triggerSourceIdsByClassification`, `classificationSourceIds`, `approvedSourceIds`, `excludedSourceIds`, `classificationCounts`, `approvedClassificationCounts`, `excludedClassificationCounts`, `isReviewedDistinctFacility`, `isBlockedSourceId`, `findByTriggerSourceId`, `findByAnySourceId`, `classificationForAnySourceId`.
- Includes an RFC4180 CSV reader supporting quoted commas, escaped quotes, CRLF, embedded newlines, and BOM.
- `DISTINCT_FACILITIES` allows only `POSSIBLE_DUPLICATE` bypass for exact `duplicate_source_record_id`.
- No merge, retention choice, source correction, classification rewriting, or external verification.

### `HospitalDirectoryImportService.java`

- Added `app.import.duplicate-review-csv-path` injection; default `../data-import/reports/phase-10e-4-duplicate-candidates.csv`.
- Loads review policy for each `analyse(...)` run.
- Applies reviewed exclusions before duplicate checks.
- `DISTINCT_FACILITIES`: only `possibleDuplicate` can be rescued; **`source-ID`, `EXACT`, invalid, DB, reviewed-exclusion, hospital-only checks are unchanged.**
- `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `NEEDS_MANUAL_VERIFICATION`, and unknown/blocked source IDs cannot reach `saveAndFlush`.
- Final guard before `saveAndFlush` rejects any `reviewPolicy.isBlockedSourceId(sourceRecordId)`.
- `EXACT_DUPLICATE` cannot be bypassed by `DISTINCT_FACILITIES`.
- `POSSIBLE_DUPLICATE` can be bypassed only by explicitly reviewed `DISTINCT_FACILITIES`.
- Existing `directoryRepository.findByDataSourceAndSourceRecordId`, `findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase`, `findByNameIgnoreCaseAndDistrictIgnoreCaseAndStateIgnoreCase`, in-batch sets, source-ID protection, and invalid-row rejection remain.
- Existing `@Transactional`, `@Transactional(readOnly=true)`, `saveAndFlush`, full-batch rollback, and ADMIN enforcement are unchanged.
- `FacilityDirectoryCreateRequest` remains hospital `HOSPITAL`; `dataSource=HOSPITAL_DIRECTORY_CSV`; `sourceRecordId` preserved; contact phone only from source; `contactEmail=null`; `city=null`; `latitude=null`; `longitude=null`; links null.
- `verificationStatus=VerificationStatus.PENDING`; no auto-approval.
- Invalid rows preserve `source_record_id` when available; `safeId` renders missing IDs as `?`; invalid source IDs are emitted separately.
- `sourceRecordId`, name/address/district/state, validation, CSV parser, insertion mapping, source fields, or importer destination are not weakened.
- No blood-bank ingestion, fake accounts, hospital/blood-bank account changes, schema changes, or direct SQL.

### `FacilityDirectoryImportReport` DTO

Added fields while retaining original fields and original constructor for compatibility:

- `approvedReviewClassifications` — currently `DISTINCT_FACILITIES=6`
- `approvedReviewSourceIds` — six explicitly eligible reviewed source IDs
- `excludedReviewClassifications` — `CONFIRMED_DUPLICATE=1`, `LIKELY_DUPLICATE=1`, `NEEDS_MANUAL_VERIFICATION=2`
- `excludedReviewSourceIds` — explicitly blocked source IDs
- `reviewClassificationSourceIds` — source IDs per all four recommendations
- `existingDatabaseMatches` + `existingDatabaseMatchSourceIds`
- `otherDuplicateMatches` + `otherDuplicateMatchSourceIds`
- `invalidSourceIds`
- `finalProposedImportSet`

Existing outputs remain: `csvPath`, `totalRecords`, `newRecordsEligible`, `existingSourceIdMatches`, `exactDuplicates`, `possibleDuplicates`, `invalidRecords`, `insertedRecords`, `details`. `newRecordsEligible` equals `finalProposedImportSet.size`. `insertedRecords=0` on dry-run; `insertedRecords` would equal actual successful `saveAndFlush` count on a separately authorized execute, which was not called.

Per-record details retain `ELIGIBLE`, `INVALID`, `EXISTING_SOURCE_ID`, `EXACT_DUPLICATE`, `POSSIBLE_DUPLICATE`, add `REVIEW_EXCLUDED_CONFIRMED_DUPLICATE`, `REVIEW_EXCLUDED_LIKELY_DUPLICATE`, `REVIEW_EXCLUDED_NEEDS_MANUAL_VERIFICATION`, `REVIEW_EXCLUDED_UNREVIEWED` defensively if reached, and `REVIEWED_DISTINCT_FACILITY`. Review exclusions print `REVIEW_EXCLUDED_<CLASSIFICATION>`; `UNREVIEWED` is not a review classification and cannot itself cause exclusion.

### `application.properties`

Added non-secret `app.import.duplicate-review-csv-path=${DUPLICATE_REVIEW_CSV_PATH:...}`. No credentials were added. Existing hospital CSV path, ADMIN, token, transaction, and all unrelated configuration remain.

### `FacilityDirectoryImportController.java`

**Not changed.** `GET /api/facilities/import/dry-run` remains read-only. `POST /api/facilities/import/execute` remains ADMIN-only with existing explicit confirmation. No controller check was removed. No controller execution was called.

## 5. Tests

### Test files

**Extended `HospitalDirectoryImportTests.java`.** Original 8 tests retained; added tests for:

1. All four reviewed recommendations.
2. Exact ten candidates and source IDs read from Phase 10E.4.
3. Exactly six `DISTINCT_FACILITIES`.
4. Confirmed IDs `31619`, `31635`.
5. Likely IDs `31400`, `31624`.
6. Unresolved IDs `31020`, `31021`, `30986`, `31088`.
7. `DISTINCT_FACILITIES` IDs `31025`, `31602`, `31615`, `31837`, `31896`, `31897`.
8. Synthetic `DISTINCT_FACILITIES` no longer blocked by `POSSIBLE_DUPLICATE`.
9. `DISTINCT_FACILITIES` insertion in **test-only H2**, `PENDING`, no invented city/coordinates/email; not real import.
10. `CONFIRMED_DUPLICATE` excluded; duplicate member not inserted; confirmed member not inserted in synthetic conservative test.
11. `LIKELY_DUPLICATE` excluded pending resolution; no automatic choice.
12. Both `NEEDS_MANUAL_VERIFICATION` candidates excluded pending verification.
13. `DISTINCT_FACILITIES` cannot override `EXISTING_SOURCE_ID`.
14. `DISTINCT_FACILITIES` cannot override `EXACT_DUPLICATE`.
15. Invalid/unknown review classifications fail safely; blank and lowercase values rejected; unknown `UNKNOWN_CLASSIFICATION` rejected.
16. No dry-run writes.
17. Actual cleaned source dry-run on actual **1,158** records: total, invalid, inserted, reviewed counts, six included, excluded listed, `finalProposedImportSet`, no `saveAndFlush`.
18. Transactional save-failure propagation test.
19. Existing invalid, blood-bank, no-invented-fields, no-fake-links, repeat-import, `PENDING`, public-safeguard-adjacent importer tests retained.

**Created `HospitalDirectoryImportRollbackTests.java`.** Uses Spring `@MockitoSpyBean`, test-only H2, two valid temporary records, injected second `saveAndFlush` failure. Verifies **first inserted record is rolled back after later failure; second does not remain.** First-save/second-save order is checked; no records remain. No real database access.

**Retained existing** source-ID, in-batch, invalid, hospital-only, `PENDING`, `NULL`, transactional, confirmation-token, `@Transactional`, repository, controller, and related tests. **ADMIN authorization itself remains implemented and unchanged; controller remains ADMIN-only.**

### Full backend test result

Command run in `blood-donation`:

```powershell
.\mvnw.cmd test
```

Final result:

```text
Tests run: 49, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

Breakdown from final run:

| Test class | Tests | Failures | Errors | Skipped |
|---|---:|---:|---:|---:|
| `ApiIntegrationTests` | 12 | 0 | 0 | 0 |
| `BloodDonationApplicationTests` | 1 | 0 | 0 | 0 |
| `FacilityDirectoryTests` | 14 | 0 | 0 | 0 |
| `HospitalDirectoryImportRollbackTests` | 1 | 0 | 0 | 0 |
| `HospitalDirectoryImportTests` | 19 | 0 | 0 | 0 |
| `UtilityTests` | 2 | 0 | 0 | 0 |
| **Total** | **49** | **0** | **0** | **0** |

Targeted verification also passed `actualCleanedSourceDryRunRepresentsPhase10E4ReviewedDecisions`, `transactionRollbackStillWorksWhenLaterSaveFails`, and `HospitalDirectoryImportRollbackTests`.

**No React tests were run because no React/frontend file changed.**

### Warnings

No test failures. Non-blocking warnings observed include existing deprecation warnings, Mockito dynamic-agent notices, JDK sharing notices, and unrelated Spring/Spring-Data warnings in test logs. No warning required weakening checks. Test-only H2 is not production fallback; actual production configuration remains MySQL. Real-MySQL checks in this phase are read-only.

## 6. Final dry-run logic verification

### Before remediation (Phase 10E.3 / 10E.5 raw importer)

On confirmed empty `bb_facility_directory`, **1,158** hospital records:

- Raw `ELIGIBLE`: **1,148**
- `EXACT_DUPLICATE`: **1**
- `POSSIBLE_DUPLICATE`: **9**
- `INVALID`: **0**
- `EXISTING_SOURCE_ID`: **0**
- `INSERTED`: **0**
- `1,148 + 1 + 9 + 0 + 0 = 1,158`

### After remediation (Phase 10E.4-aware dry-run on actual cleaned source + explicitly mocked empty repository)

- `totalRecords`: **1,158**
- `newRecordsEligible`: **1,151**
- `existingSourceIdMatches`: **0**
- `exactDuplicates`: **0**
- `possibleDuplicates`: **0**
- `invalidRecords`: **0**
- `insertedRecords`: **0**
- `existingDatabaseMatches`: **0**
- `otherDuplicateMatches`: **0**
- `approvedReviewClassifications.DISTINCT_FACILITIES`: **6**
- `excludedReviewClassifications.CONFIRMED_DUPLICATE`: **1**
- `excludedReviewClassifications.LIKELY_DUPLICATE`: **1**
- `excludedReviewClassifications.NEEDS_MANUAL_VERIFICATION`: **2**
- `finalProposedImportSet`: **1,151** source IDs
- Reviewed exclusions account for `CONFIRMED_DUPLICATE` + `LIKELY_DUPLICATE` + `NEEDS_MANUAL_VERIFICATION` + `DISTINCT_FACILITIES`: **4 + 6 = 10** reviewed source IDs in Phase 10E.4 trigger mapping, with `DISTINCT_FACILITIES` moved to proposed and others blocked.

**Reconciliation:** `1,148 + 6 - 1 - 2 + 0 + 0 + 0 + 0 = 1,151`. `CONFIRMED_DUPLICATE` has no additional net change relative to raw importer because only its duplicate member was already skipped. Reviewed `CONFIRMED`, `LIKELY`, `UNRESOLVED`, and `DISTINCT` are not silently relabelled as generic duplicate counts. **All 10 Phase 10E.4 trigger candidates are represented.**

**No `UNRESOLVED` output classification was added; unresolved means `NEEDS_MANUAL_VERIFICATION`.** No output classification `UNKNOWN`, `LIKELY`, `CONFIRMED`, or `DISTINCT` alias was added; unknown review values throw.

## 7. Database verification (actual MySQL; read-only)

Connected to real `bloodbridge_db`, **MySQL 8.0.17**; not H2.

| Check | Before Phase 10E.6 known baseline | Final read-only result |
|---|---:|---:|
| `bb_facility_directory` | 0 | **0** |
| `bb_hospitals` | 1 | **1** |
| `bb_blood_banks` | 2 | **2** |
| `bb_users` | 5 | **5** |
| `bb_facility_directory` columns | 17 | **17** |
| `bb_facility_directory` foreign keys | 2 | **2** |
| `ck_facility_directory_not_both_linked` | 1 | **1** |
| Non-`PENDING` directory records | 0 | **0** |
| Non-`HOSPITAL` directory records | 0 | **0** |

Foreign keys verified: `linked_hospital_id` → `bb_hospitals.id`, `linked_blood_bank_id` → `bb_blood_banks.id`. Check `ck_facility_directory_not_both_linked` remains. Required directory columns include `id`, `facility_type`, `name`, `address`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_phone`, `contact_email`, `data_source`, `source_record_id`, `imported_at`, `verification_status`, `linked_hospital_id`, `linked_blood_bank_id`. No schema changes.

**Real-MySQL queries were `SELECT` only.** No real `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`, migration, direct SQL write, schema operation, account operation, approval, link operation, or `verification_status` change. `spring.jpa.hibernate.ddl-auto` was not changed; no backend restart was performed. No `POST /api/facilities/import/execute`. No `CONFIRM_IMPORT`. No `CONFIRM_IMPORT` request. No `CONFIRM_IMPORT` token sent. No actual hospital/blood-bank import. No blood-bank import. No Phase 10E.7 / Phase 11.

**Hospital/blood-bank account tables:** `bb_hospitals`, `bb_blood_banks`, `bb_users` counts unchanged; no account created, modified, deleted, approved, promoted, or linked; no fake user.

**Public API verification:** source inspection confirms `FacilityDirectoryController.listApproved` uses approved-only `directoryService.getApproved`, `getApproved(id)` returns only `APPROVED`, and `listApproved` is public to authenticated users; no `PENDING` can be publicly returned. `PENDING` imported records would not appear until separate authorized verification, which was not called. Currently no `PENDING`, no `APPROVED`, no directory records; public API total is empty. No application `POST` execute API call.

## 8. Source integrity and changed files

### Source CSV / Phase 10E.4 integrity

Original source checksums computed before and after full backend test in this phase:

| Source | SHA256 before | SHA256 after | Changed |
|---|---|---|---|
| `data-import/original/hospital_directory.csv` | `1DDCAD9F9B922142A4374C7B89B70FB6CEFD8A257448C70A61E1C07D98845134` | `1DDCAD9F9B922142A4374C7B89B70FB6CEFD8A257448C70A61E1C07D98845134` | No |
| `data-import/processed/west-bengal-hospitals-cleaned.csv` | `535D886C8A599D8C4B410E796988C4C6E98AB51760287A5DB2A4616DF759CAA6` | `535D886C8A599D8C4B410E796988C4C6E98AB51760287A5DB2A4616DF759CAA6` | No |
| `data-import/rejected/west-bengal-hospitals-review.csv` | `2588A2C9C009C295BFAA0B59741976AF10A5E02F23250260A9F2453AB001850D` | `2588A2C9C009C295BFAA0B59741976AF10A5E02F23250260A9F2453AB001850D` | No |
| `data-import/processed/west-bengal-blood-bank-candidates.csv` | `A82862965955B3520FE47BBF4278CBF53DBB4E2BB111FA7AC6A6C68D9C970E20` | `A82862965955B3520FE47BBF4278CBF53DBB4E2BB111FA7AC6A6C68D9C970E20` | No |

Additional read-only checks:

- Cleaned hospital count remains **1,158**; six-row manual review remains **6**; blood-bank candidate count remains **87**; original source remains **30,273**.
- Six manual-review records excluded; six IDs and names absent from cleaned source.
- 87 blood-bank candidates excluded; IDs/names absent from cleaned source.
- `facility_type=HOSPITAL`; `data_source=HOSPITAL_DIRECTORY_CSV`; no `BLOOD_BANK`.
- No duplicate `source_record_id`.
- Cleaned CSV checksum matches earlier read-only checkpoint `535D...AA6` (abbreviated here; full checksum above).
- **Phase 10E.4 report and candidate CSV were read only, not regenerated or edited.**
- Phase 10E.3 report not edited.
- No original, cleaned, review, or blood-bank CSV was modified or regenerated.

### Phase 10E.6 changed files

1. `blood-donation/src/main/java/Blood/Donation/service/DuplicateReviewPolicy.java` — **new**
2. `blood-donation/src/main/java/Blood/Donation/service/HospitalDirectoryImportService.java` — remediated
3. `blood-donation/src/main/java/Blood/Donation/dto/FacilityDirectoryImportDtos.java` — extended report + compatible constructor
4. `blood-donation/src/main/resources/application.properties` — review CSV path configuration
5. `blood-donation/src/test/java/Blood/Donation/HospitalDirectoryImportTests.java` — added remediation tests
6. `blood-donation/src/test/java/Blood/Donation/HospitalDirectoryImportRollbackTests.java` — **new** actual rollback test
7. `data-import/reports/phase-10e-6-importer-remediation-report.md` — this report

No `FacilityDirectoryImportController.java`, `FacilityDirectoryRepository.java`, `FacilityDirectory.java`, schema, SQL, migration, test CSV source, original CSV, cleaned CSV, rejected CSV, blood-bank CSV, React, frontend, JavaScript, CSS, `package.json`, or `package-lock.json` file was changed in this phase.

### Unrelated pre-existing working-tree changes

Unrelated changes already present were **not made, overwritten, reverted, reformatted, staged, committed, or cleaned**. Repository-wide `git diff` shows pre-existing frontend changes including `package-lock.json`, `package.json`, `src/App.jsx`, `src/main.jsx`, `src/pages/Login.jsx`, `src/styles/components.css`, `vite.config.js`; unrelated untracked files/directories also remain. Phase 10E.6 did not touch them.

## 9. Safety restrictions honored

- **No actual import.** No `POST /api/facilities/import/execute`.
- **No `CONFIRM_IMPORT`.** No confirmation token sent.
- No `INSERT`, `UPDATE`, `DELETE`, schema change, migration, truncation, drop, alter, direct SQL write, transaction writes to real MySQL.
- No source CSV edits/regeneration; no original or cleaned checksum change; no source record merge/delete/alteration.
- No blood-bank candidate import; no `BLOOD_BANK`; no wrong `facility_type`; no wrong `data_source`.
- No six manual-review hospital records.
- No approvals; all would-be imported records remain `PENDING`; no verification status changes.
- No `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `NEEDS_MANUAL_VERIFICATION`, `CONFIRMED`, unknown reviewed record, or otherwise blocked source ID can reach `saveAndFlush`.
- No auto-choice or merge for `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `NEEDS_MANUAL_VERIFICATION`.
- `DISTINCT_FACILITIES` bypass is limited to `POSSIBLE_DUPLICATE`, not any existing hard protection.
- No invented `city`, `latitude`, `longitude`, `contact_email`, `contact_phone`, address, name, district, state, source ID, website, contact, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `pincode`, `town`, `suburb`, `village`, `Location_Coordinates`, or other data.
- No geocoding, external verification, external data, `wbhealthresult.in`, or unverified source.
- No accounts, roles, linked hospital, linked blood bank, `bb_hospitals`, `bb_blood_banks`, `bb_users`, or fake user changes.
- No React/frontend redesign or modification.
- No passwords, credentials, tokens, secrets, `CONFIRM_IMPORT`, or access tokens printed/saved in reports; temporary read-only query helpers removed; token/password not persisted.
- No retry, no duplicate import, no repeated actual execution.
- No Phase 10E.7 or Phase 11; no blood-bank import; no subsequent phase started.

## 10. Limitations and separately required approval

1. `CONFIRMED_DUPLICATE` handling excludes `duplicate_source_record_id`; it does **not** choose which contradictory record/field to retain, merge `pincode`, phone, website, `Location`, address, or other metadata, or delete `primary_source_record_id`.
2. `LIKELY_DUPLICATE` handling conservatively blocks both `31400` and `31624`; it does not implement retention of the fuller `31624`, address punctuation choice, contact/email merging, `Formerly Loudon Street` resolution, or contradiction resolution.
3. `NEEDS_MANUAL_VERIFICATION` remains blocked; no in-source inference is treated as external verification. Both members in each unresolved pair require human review.
4. `DISTINCT_FACILITIES` bypasses only `POSSIBLE_DUPLICATE`. If `EXACT_DUPLICATE`, `EXISTING_SOURCE_ID`, invalid, DB match, reviewed exclusion, or hospital-only checks trigger, record remains excluded. No per-record override for those checks.
5. Final count `1,151` is conditional on explicitly reviewed Phase 10E.4 inputs and an otherwise empty/non-conflicting database. Real `bb_facility_directory` currently has **0**; actual import-time output must re-run transactional checks against then-current DB state. No actual final inserted set exists.
6. Reviewed source IDs are keyed to `duplicate_source_record_id`. Unknown review classifications, unknown source IDs not independently matching, blank/invalid review data, or changed review source cause safe failure/exclusion according to checks; no fuzzy matching is added.
7. Historical raw Phase 10E.3 `1,148 + 1 + 9` counts are retained as historical; they are not represented as post-remediation final counts.
8. No external factual verification, merging, source correction, data enrichment, geocoding, approval, schema migration, public API change, account provisioning, or frontend change.
9. Running backend on localhost would require restart to load remediation; not performed. No real-MySQL remediation dry-run was called in this phase; logic verified in full automated tests + actual CSV mocked-empty test + read-only real-MySQL state checks.
10. Any actual import requires **separate explicit human review/approval**, resolution of all inconsistent report wording noted elsewhere, confirmation no unexpected DB/source changes, and separately authorized execution. This phase does not authorize it.

## Final verification and stop

- Full backend tests: **49 / 49 passed**.
- Reviewed classifications: **1 confirmed + 1 likely + 2 unresolved + 6 distinct = 10**.
- Reviewed `DISTINCT_FACILITIES`: **6**; confirmed/likely/unresolved excluded; no other duplicate protection removed.
- Remediation dry-run on actual **1,158**-record source + explicitly mocked empty DB: **1,151 proposed**, **0 invalid**, **0 inserted**, **0 unexpected DB/existing/duplicate matches**.
- `finalProposedImportSet` populated; per-record reviewed and duplicate reporting populated; `PENDING`, NULL, hospital-only, source-ID, transactional, ADMIN checks intact.
- Real MySQL `bb_facility_directory`: **0**; `bb_hospitals`: **1**; `bb_blood_banks`: **2**; `bb_users`: **5**; unchanged; schema intact.
- Original + cleaned + review + blood-bank source checksums/counts unchanged; Phase 10E.4 files unchanged.
- No React/source-code/application-unrelated files touched; unrelated pre-existing changes untouched.
- No `CONFIRM_IMPORT`; no actual import; no `POST /api/facilities/import/execute`; no database/source writes in verification; no blood banks; no Phase 10E.7.

**STOP after Phase 10E.6. Await human review. Do not start Phase 10E.7, Phase 11, or any import automatically.**
