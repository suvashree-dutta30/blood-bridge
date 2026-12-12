# Phase 10D — Data Quality Review Report

**Status:** Read-only inspection. No modifications to source files, CSV files, or backend code.

**Date:** 11-12-2026

---

## 1. Hospital Dataset Inspection

### Source File: `data-import/original/hospital_directory.csv`

| Metric | Value |
|--------|-------|
| Total records (all states) | 30,273 |
| West Bengal records | 1,164 |

### Cleaned Output: `data-import/processed/west-bengal-hospitals-cleaned.csv`

| Metric | Value |
|--------|-------|
| Total records | 1,158 |
| Records with state = West Bengal | 1,158 |

### Review Output: `data-import/rejected/west-bengal-hospitals-review.csv`

| Metric | Value |
|--------|-------|
| Total records | 6 |
| Records missing address | 6 |
| Records missing coordinates | 6 |
| Records missing phone | 6 |
| Records missing email | 6 |

### Missing Field Analysis (Cleaned CSV)

| Field | Missing Count | Notes |
|-------|---------------|-------|
| name | 0 | All records have names |
| address | 0 | All records have addresses |
| city | 1,158 | **All records missing** — city column is empty; city data appears to be stored in district column |
| district | 0 | All records have district values |
| state | 0 | All records = West Bengal |
| latitude | 1,158 | **All records missing** |
| longitude | 1,158 | **All records missing** |
| contact_phone | 768 | |
| contact_email | 1,158 | All records missing |
| registration_number | 1,158 | All records missing |
| beds | 1,158 | All records missing |
| establishment_year | 1,158 | All records missing |
| ownership_type | 1,158 | All records missing |
| hospital_category | 1,116 | |
| hospital_care_type | 1,119 | |
| discipline | 1,119 | |
| subdistrict | 1,158 | All records missing |
| pincode | Some missing | |
| town | 1,158 | All records missing |
| suburb | 1,158 | All records missing |
| village | 1,158 | All records missing |

### Coordinate Analysis

- **Records with latitude/longitude:** 0 — No records have coordinates
- **Records without coordinates:** 1,158 (all)
- All records cannot be plotted on a map without external geocoding

### Duplicate Analysis

| Check Type | Duplicate Groups Found | Notes |
|------------|-----------------------|-------|
| Source Record ID | 0 | All Sl No values unique |
| Name + Address + State | 2 | Two pairs of records with same name/address/state |
| Name + City + State | 27 | 27 groups with same name/city/state combinations |

Duplicates were **not deleted** — flagged for manual review only.

### Reconciliation Against Source

| Metric | Value |
|--------|-------|
| Total West Bengal records in source CSV | 1,164 |
| West Bengal records with address in source | 1,158 |
| West Bengal records without address | 6 |
| Records in cleaned CSV | 1,158 |
| Records in review CSV | 6 |
| **Total accounted for** | **1,164** ✅ |

All 1,164 West Bengal records from the source are accounted for: 1,158 in cleaned CSV + 6 in review CSV.

---

## 7. Blood Bank Candidate Data Inspection

### Source File: `data-import/processed/west-bengal-blood-bank-candidates.csv`

| Metric | Value |
|--------|-------|
| Total records | 87 |
| All records have facility_type = BLOOD_BANK | Yes |
| All records have state = West Bengal | Yes |
| All records have verification_status = PENDING | Yes |

### Missing Field Counts

| Field | Missing Count | Notes |
|-------|---------------|-------|
| facility_type | 0 | All present |
| name | 0 | All present |
| address | 87 | All missing |
| city | 87 | All missing |
| district | 0 | All present |
| state | 0 | All present |
| latitude | 87 | All missing |
| longitude | 87 | All missing |
| contact_phone | ~77 | Partial — some records have phone |
| contact_email | 87 | All missing |
| data_source | 0 | All present |
| source_record_id | 0 | All present |
| verification_status | 0 | All present |
| verification_notes | 0 | All present |
| source_url | 0 | All present |
| verification_date | 0 | All present |

### Source Identity: wbhealthresult.in

**CRITICAL:** wbhealthresult.in is NOT wbhealth.gov.in. These are different domains.

- wbhealthresult.in claims to be "Designed & Developed by Department of Health & Family Welfare (GOVT. of West Bengal)" — this is **self-claimed** on its own page
- The official West Bengal Health Department website is `wbhealth.gov.in`
- wbhealth.gov.in blood bank page loads data dynamically via JavaScript and cannot be accessed via static HTTP
- wbhealthresult.in blood bank page is static HTML but its authenticity as a government website is **not independently verified**

**Conclusion:** wbhealthresult.in is NOT independently verified as an official government website. All 87 records from this source are **unverified**.

### District-wise Distribution (87 records)

| District | Count |
|----------|-------|
| Alipurduar | 3 |
| Bankura | 5 |
| Basirhat HD | 1 |
| Birbhum | 2 |
| Bishnupur HD | 1 |
| Coochbehar | 3 |
| Dakshin Dinajpur | 2 |
| Darjeeling | 4 |
| Diamond Harbour HD | 2 |
| Hooghly | 4 |
| Howrah | 2 |
| Jalpaiguri | 2 |
| Jhargram | 3 |
| Kalimpong | 1 |
| Kolkata | 8 |
| Malda | 2 |
| Murshidabad | 6 |
| Nadia | 6 |
| Nandigram HD | 2 |
| North 24 Pgs | 5 |
| Paschim Bardhaman | 2 |
| Paschim Medinipur | 4 |
| Purba Bardhaman | 3 |
| Purba Medinipur | 4 |
| Purulia | 2 |
| Rampurhat HD | 1 |
| South 24 Pgs | 4 |
| Uttar Dinajpur | 2 |
| **Total** | **87** |

---

## 7. Import Readiness Classification

### Hospital Data (1,158 records)

| Classification | Count | Reason |
|---------------|-------|--------|
| READY_FOR_IMPORT | **0** | No records have city data (all missing) — city is a required field in Hospital entity |
| NEEDS_VERIFICATION | 1,158 | All records have name and address but missing city; no coordinates; missing phone/email |
| REJECTED | **0** | No records are invalid — they just lack required fields |

### Blood Bank Data (87 records)

| Classification | Count | Reason |
|---------------|-------|--------|
| READY_FOR_IMPORT | **0** | Source identity unverified (wbhealthresult.in is not wbhealth.gov.in); all records lack coordinates |
| NEEDS_VERIFICATION | 87 | All records have name, district, state, phone (partial), source ID |
| REJECTED | **0** | No records are invalid — they just lack required fields |

### Overall Summary

| Classification | Count |
|---------------|-------|
| READY_FOR_IMPORT | **0** |
| NEEDS_VERIFICATION | 1,245 |
| REJECTED | **0** |
| **Total** | **1,245** |

---

## 8. Duplicate and Data Safety Review

### Duplicate Analysis (Hospital Data)

| Check Type | Duplicate Groups | Notes |
|------------|-----------------|-------|
| Source Record ID | 0 | All Sl No values unique |
| Name + Address + State | 2 | Two pairs of records with same name/address/state |
| Name + City + State | 27 | 27 groups with same name/city/state combinations |

### Duplicate Analysis (Blood Bank Data)

| Check Type | Duplicate Groups | Notes |
|------------|-----------------|-------|
| Source Record ID | 0 | All Sl No values unique (1–87) |
| Name + Address + State | 0 | Addresses all missing |
| Name + City + State | 0 | All city fields empty |

**No duplicate records deleted or merged.** All records preserved with original source record IDs.

### Safety Checks

| Check | Status |
|-------|--------|
| No user accounts created | ✅ Confirmed |
| No inventory records created | ✅ Confirmed |
| No existing hospital/blood bank records modified | ✅ Confirmed |
| No records approved (all PENDING) | ✅ Confirmed |
| No coordinates invented | ✅ Confirmed |
| No missing data fabricated | ✅ Confirmed |
| No duplicate records deleted or merged | ✅ Confirmed |

---

## 7. Final Recommendation for Phase 10E

### NOT READY FOR IMPORT

Neither dataset is ready for import into the `bb_facility_directory` table without further work:

**Hospital Data (1,158 records):**
- **Blocker:** All records missing `city` field (required by Hospital/FacilityDirectory entity)
- **Blocker:** All records missing `latitude`/`longitude` (cannot be mapped)
- **Issue:** All records missing `contact_email`
- **Issue:** 6 records separated into review CSV due to missing address
- **Issue:** Data quality concerns — city column appears empty; city data may be misplaced into district field
- **Issue:** 2 duplicate groups by name+address+state; 27 by name+city+state

**Blood Bank Data (87 records):**
- **Blocker:** Source identity unverified (wbhealthresult.in is not wbhealth.gov.in)
- **Blocker:** All records missing coordinates
- **Issue:** All records missing addresses
- **Issue:** All records missing email addresses
- **Issue:** No reuse license published on source website
- **Issue:** No source date/timestamp available

### Recommended Next Steps for Phase 10E

1. **Obtain coordinates** for all 1,245 records through external geocoding (address-based) or from official sources
2. **Obtain addresses** for all records (hospital data has addresses but blood bank data does not)
3. **Verify source identity** of wbhealthresult.in or obtain data from an officially verified source (wbhealth.gov.in, e-RaktKosh, data.gov.in with API key)
4. **Resolve duplicate candidates** through manual review (2 hospital groups by name+address+state; 27 by name+city+state)
5. **Obtain reuse license confirmation** from wbhealthresult.in or use an officially licensed data source

**No records are READY_FOR_IMPORT in their current state.** All 1,245 records require additional data enrichment or verification before they can be imported into the `bb_facility_directory` table.

---

## Generated Files

| File | Path | Description |
|------|------|-------------|
| Report | `data-import/reports/phase-10d-data-quality-review.md` | This report |
| Readiness CSV | `data-import/reports/phase-10d-import-readiness.csv` | Per-record import readiness classification |
