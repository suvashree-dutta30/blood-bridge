# Phase 10E.1 — Safe Hospital Import Preparation Report

**Status:** Read-only planning. No imports, no SQL executed, no code changes.

**Date:** 11-12-2026

---

## 1. Record Count Reconciliation

| Metric | Value |
|--------|-------|
| Original source CSV (all states) | 30,273 |
| West Bengal records in original source | 1,164 |
| Cleaned hospital CSV records | 1,158 |
| Review CSV records | 6 |
| Cleaned + Review | **1,164** ✅ |

**Result: Reconciliation PASSED.** All 1,164 West Bengal records are accounted for: 1,158 in cleaned CSV + 6 in review CSV.

---

## 2. CSV-to-Entity Field Mapping

### Target Entity: `FacilityDirectory` (table `bb_facility_directory`)

| CSV Column | Entity Field | Entity Column | Nullable? | Mapping Decision |
|------------|-------------|---------------|-----------|------------------|
| `facility_type` (constant "HOSPITAL") | `facilityType` | `facility_type` | NO | Set to `HOSPITAL` |
| `name` | `name` | `name` | NO | Direct copy — all 1,158 have names |
| `address` | `address` | `address` | YES | Direct copy — all 1,158 have addresses |
| `city` | `city` | `city` | YES | **NULL** — all 1,158 missing |
| `district` | `district` | `district` | YES | Direct copy — all 1,158 have district |
| `state` | `state` | `state` | YES | Direct copy — all = "West Bengal" |
| `latitude` | `latitude` | `latitude` | YES | **NULL** — all 1,158 missing |
| `longitude` | `longitude` | `longitude` | YES | **NULL** — all 1,158 missing |
| `contact_phone` | `contactPhone` | `contact_phone` | YES | Direct copy where present (390 records), else NULL |
| `contact_email` | `contactEmail` | `contact_email` | YES | **NULL** — all 1,158 missing |
| `data_source` | `dataSource` | `data_source` | NO | Set to `"HOSPITAL_DIRECTORY_CSV"` |
| `source_record_id` | `sourceRecordId` | `source_record_id` | YES | Direct copy — all 1,158 have Sr_No |
| *(constant)* | `verificationStatus` | `verification_status` | NO | Set to `PENDING` |
| *(not in CSV)* | `importedAt` | `imported_at` | NO | Auto-set by `@CreationTimestamp` |
| *(not mapped)* | `linkedHospital` | `linked_hospital_id` | YES | NULL — no artificial accounts |
| *(not mapped)* | `linkedBloodBank` | `linked_blood_bank_id` | YES | NULL — no artificial accounts |

### Fields That Cannot Be Populated Without Inventing Data

| Field | Reason |
|-------|--------|
| `city` | All 1,158 records have empty city column. City data appears to be stored in `district` column in source. |
| `latitude` / `longitude` | No coordinate data exists in source. No geocoding permitted. |
| `contact_email` | No email data exists in source. |
| `linkedHospital` | No registered hospital accounts correspond to directory records. No fake users permitted. |
| `linkedBloodBank` | Directory records are hospitals, not blood banks. |

---

## 3. Data Safety Rules

| Rule | Implementation |
|------|---------------|
| Missing coordinates preserved as NULL | CSV empty → entity `null` → SQL NULL |
| Source attribution preserved | `dataSource = "HOSPITAL_DIRECTORY_CSV"` |
| Original source record IDs preserved | `sourceRecordId` copied from `Sr_No` |
| All records PENDING | `verificationStatus = VerificationStatus.PENDING` |
| No artificial user accounts | `linkedHospital` and `linkedBloodBank` remain NULL |
| No fabricated data | Only directly mapped fields are copied; all others NULL |
| Blood bank records excluded | 87 candidate records NOT imported; kept NEEDS_VERIFICATION |

---

## 4. Duplicate Prevention Strategy

### Existing Repository Methods (Already Implemented)

| Method | Purpose |
|--------|---------|
| `findByDataSourceAndSourceRecordId(String, String)` | Exact source + record ID match |
| `findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(String, String, String)` | Case-insensitive name+address+state match |
| `findByNameIgnoreCaseAndCityIgnoreCaseAndStateIgnoreCase(String, String, String)` | Case-insensitive name+city+state match |

### Existing Service Logic (`create()` method)

The service already performs three duplicate checks before insert:
1. Source + source record ID — **primary key** for idempotency
2. Name + address + state — case-insensitive match
3. Name + city + state — case-insensitive match (fallback)

**Duplicate handling:** Throws `DuplicateResourceException` (HTTP 409), record not inserted.

### Duplicate Candidates in Cleaned Data

| Check Type | Duplicate Groups | Action |
|------------|-----------------|--------|
| Source Record ID | 0 | No duplicates by source ID |
| Name + Address + State | 2 groups | These will be **skipped** by service duplicate detection (second record in each pair) |
| Name + City + State | 27 groups | These will be **skipped** if city is populated (but city is NULL, so this check won't trigger) |

**Important:** Since `city` is NULL for all records, the third duplicate check (`name+city+state`) will not prevent duplicates. The `name+address+state` check will handle 2 duplicate groups. The source ID check handles repeat imports.

### Recommended Dry-Run Duplicate Report

Before import, run a dry-run that:
1. Parses all 1,158 cleaned records
2. Checks each against `findByDataSourceAndSourceRecordId("HOSPITAL_DIRECTORY_CSV", Sr_No)` — skip if exists
3. Checks each against `findByNameIgnoreCaseAndAddressIgnoreCaseAndStateIgnoreCase(...)` — flag as duplicate candidate
4. Reports: records to insert, records to skip (already imported), duplicate candidates within batch
5. Does NOT insert any records

---

## 5. Transaction and Rollback Plan

### Proposed Import Process (Repeatable, Dry-Runnable)

```
Phase 10E (proposed, NOT implemented in this phase):

1. DRY RUN (default):
   - Parse CSV into FacilityDirectoryCreateRequest objects
   - Run duplicate detection against existing DB
   - Report planned inserts/skips/duplicates
   - NO writes

2. IMPORT (explicit --execute flag):
   - Single @Transactional boundary for entire batch
   - For each record:
     a. Check duplicate by source ID → skip if exists
     b. Check duplicate by name+address+state → skip if duplicate
     c. Save FacilityDirectory with PENDING status
   - If ANY record fails → entire transaction rolls back
   - Log summary: inserted count, skipped count, error count

3. POST-IMPORT VERIFICATION:
   - Query count of records with dataSource="HOSPITAL_DIRECTORY_CSV"
   - Expected: number of successful inserts
   - Verify all have verification_status=PENDING
   - Verify sample records have correct sourceRecordId values
```

### Rollback Strategy

| Scenario | Rollback Method |
|----------|----------------|
| Transaction fails mid-import | Automatic rollback — no records inserted |
| Post-import quality issue | Delete all records with `dataSource="HOSPITAL_DIRECTORY_CSV"` (scoped, reversible) |
| Re-import after cleanup | Run dry-run first, then import — source ID check prevents duplicates |
| Never rollback | Manually approved records (verification_status=APPROVED) — require explicit decision |

**Critical:** Rollback must be scoped to `dataSource="HOSPITAL_DIRECTORY_CSV"` only — never delete unrelated directory records.

---

## 6. MySQL Schema Verification Steps

### Safe Verification (No Data Modification)

| Step | Method | Purpose |
|------|--------|---------|
| 1 | Start app with `ddl-auto=update` | Hibernate creates `bb_facility_directory` if missing |
| 2 | Query `SHOW CREATE TABLE bb_facility_directory` | Verify 17 columns exist |
| 3 | Check `information_schema.KEY_COLUMN_USAGE` | Verify FK constraints on `linked_hospital_id` and `linked_blood_bank_id` |
| 4 | Check `information_schema.TABLE_CONSTRAINTS` | Verify CHECK constraint `ck_facility_directory_not_both_linked` |
| 5 | Count existing records in `bb_facility_directory` | Establish baseline before import |
| 6 | Count records by `dataSource` | Verify no prior `HOSPITAL_DIRECTORY_CSV` import |

### Schema Notes

- `spring.jpa.hibernate.ddl-auto=update` creates tables but never drops them
- No Flyway/Liquibase migration exists — schema is managed by Hibernate DDL auto-update
- The CHECK constraint `(linked_hospital_id IS NULL OR linked_blood_bank_id IS NULL)` is MySQL 8.0.16+ compatible
- Foreign keys reference `bb_hospitals(id)` and `bb_blood_banks(id)` — both tables exist

---

## 7. Security Considerations

| Consideration | Status |
|---------------|--------|
| No database passwords in source code | ✅ Config uses `${DB_PASSWORD}` env var |
| No credentials logged | ✅ Import logs only counts and source record IDs |
| Import endpoint requires ADMIN | ✅ `create()` calls `currentUser.requireAdmin()` |
| No secrets in CSV files | ✅ CSV contains only public facility data |
| All imported records PENDING | ✅ No auto-approval |
| No user accounts created | ✅ Directory is independent of `bb_users` |

---

## 8. Blood Bank Restrictions Confirmation

| Restriction | Status |
|-------------|--------|
| 87 blood bank records NOT imported | ✅ Confirmed — this plan covers hospitals only |
| All 87 kept NEEDS_VERIFICATION | ✅ Confirmed — no changes to blood bank files |
| wbhealthresult.in not described as official | ✅ Noted as unverified source |
| No geocoding or invented fields | ✅ Confirmed — all missing fields remain NULL |

---

## 9. Final Import Readiness Decision

### HOSPITAL DATA: READY FOR IMPORT (with conditions)

**Conditions that must be met before Phase 10E implementation:**

1. **City field decision**: All 1,158 records have NULL city. The `FacilityDirectory` entity allows NULL city, so import is technically valid. However, the frontend map filter by district will work (district is populated). **Decision needed:** is NULL city acceptable?

2. **Duplicate handling**: 2 duplicate groups by name+address+state will be skipped by existing service logic. **Decision needed:** skip silently or log for manual review?

3. **6 review records**: Records with missing address remain in review CSV and are NOT imported. **Decision needed:** keep in review permanently or attempt manual enrichment?

4. **Dry-run first**: Must implement and run dry-run mode before any actual import.

### BLOOD BANK DATA: NOT READY FOR IMPORT

All 87 records remain NEEDS_VERIFICATION. Source identity unverified. No import in this phase.

### Overall Recommendation

Phase 10E can proceed with hospital import **after** the conditions above are resolved. The backend architecture (`bb_facility_directory`) is ready and requires no schema changes. The import process must be implemented with dry-run mode, transactional safety, and scoped rollback.

---

## Generated File

| File | Path |
|------|------|
| This report | `data-import/reports/phase-10e-1-hospital-import-plan.md` |

---

**STOP — Phase 10E.1 complete. Awaiting your approval before implementing or running any import.**