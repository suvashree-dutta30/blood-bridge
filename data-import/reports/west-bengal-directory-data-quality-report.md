# West Bengal Directory Data Quality Report

**Date:** 2026-12-12  
**Inputs (preserved, not modified):**
- `data-import/processed/west-bengal-hospitals-cleaned.csv`
- `data-import/processed/west-bengal-blood-bank-candidates.csv`

**Import executed 2026-12-12** through the existing admin-only facility import API against the running MySQL-backed backend: **1,148 hospital directory records inserted as PENDING** (unverified, not public), 4 rejected as invalid, 0 duplicates. Re-running the dry-run afterwards shows 1,148 existing source-ID matches and 0 new eligible records (idempotent). Blood-bank candidates were **not** imported (no import pipeline for that source and no independent verification).

---

## 1. Hospital candidates

| Metric | Value |
|---|---|
| Records in file | **1,158** |
| Distinct raw district strings | **20** |
| Records with pincode | 1,157 |
| Records with latitude/longitude | **0** |
| Records with contact phone | 390 |
| Verification status | **PENDING: 1,158** (all unverified) |
| Imported into `bb_facility_directory` | **1,148 as PENDING** (not publicly visible) |
| Rejected as invalid on import | 4 (contact phone longer than the 40-character column) |
| Approved / publicly visible | **0** |
| Duplicate name+address+district groups | 1 |

Top districts (raw): Kolkata 413, Bardhaman 116, Howrah 81, Hooghly 74, North 24 Parganas 71, Medinipur East 68, South 24 Parganas 53, Nadia 49, Medinipur West 46, Bankura 35, Birbhum 31, Darjeeling 30, Murshidabad 23, Malda 21, Cooch Behar 13, Jalpaiguri 13, Purulia 10, Dinajpur Uttar 6, Dinajpur Dakshin 3, “24 Pargs (N)” 2.

**Source note:** records were derived from a hospital directory CSV (source id fields present). They have not been independently verified against an official West Bengal source in this run; they must be imported as `PENDING`/`NEEDS_VERIFICATION` and not presented as official.

## 2. Blood bank candidates

| Metric | Value |
|---|---|
| Records in file | **87** |
| Distinct raw district strings | **29** |
| Records with contact phone | 86 |
| Records with latitude/longitude | **0** |
| Verification status | PENDING 85, malformed value 2 |
| Duplicate name+district groups | 0 |

**Source note:** the file’s source is `wbhealthresult.in` (claimed West Bengal Health Department). Per the Phase 11A report this domain has **not** been independently confirmed as an official source. These records must remain unverified candidates until independently checked.

## 3. District normalization map (for review before import)

Only unambiguous variants are auto-mapped. Ambiguous legacy labels stay flagged for manual review.

| Raw label | Canonical district | Confidence |
|---|---|---|
| `North 24 Parganas`, `North 24 Pgs`, `24 Pargs (N)` | North 24 Parganas | High |
| `South 24 Parganas`, `South 24 Pgs` | South 24 Parganas | High |
| `Coochbehar` | Cooch Behar | High |
| `Medinipur East` | Purba Medinipur | High |
| `Medinipur West` | Paschim Medinipur | High |
| `Dinajpur Uttar` | Uttar Dinajpur | High |
| `Dinajpur Dakshin` | Dakshin Dinajpur | High |
| `Bardhaman` | **Needs review** (split into Purba/Paschim Bardhaman in 2017) | Low |
| `Diamond Harbour HD` | **Needs review** (health-district designation) | Low |
| `Nandigram HD` | **Needs review** (health-district designation) | Low |
| Others (Kolkata, Howrah, Hooghly, Nadia, Murshidabad, Malda, Jalpaiguri, Darjeeling, Birbhum, Bankura, Purulia, Alipurduar, Jhargram, Kalimpong, Purba/Paschim Bardhaman, Purba/Paschim Medinipur, Uttar/Dakshin Dinajpur) | unchanged | High |

## 4. Data quality findings

1. **No coordinates** in either file → map markers are not possible for these records until geocoding is done.
2. **Inconsistent district naming** between and within files (legacy vs current names):
   - `Bardhaman` (may be Purba or Paschim Bardhaman after the 2017 split)
   - `Medinipur East` ↔ `Purba Medinipur`, `Medinipur West` ↔ `Paschim Medinipur`
   - `Dinajpur Uttar` ↔ `Uttar Dinajpur`, `Dinajpur Dakshin` ↔ `Dakshin Dinajpur`
   - `24 Pargs (N)` / `North 24 Pgs` ↔ `North 24 Parganas`; `South 24 Pgs` ↔ `South 24 Parganas`
   - `Coochbehar` ↔ `Cooch Behar`
   - `Diamond Harbour HD`, `Nandigram HD` are health-district designations, not standard district names → **needs manual review**
3. **All records are unverified** → use `PENDING`/`NEEDS_VERIFICATION`; never display as official.
4. One duplicate hospital group exists (same name+address+district) → the existing importer’s duplicate review policy should handle it; do not delete source records.
5. Two blood bank rows have a non-enum verification value → fix to a valid status before import.

## 5. Import execution (actual)

The backend was already running with MySQL, so the existing admin-only import workflow was used directly (no database password was read or exposed):

1. `GET /api/facilities/import/dry-run` → total 1,158, eligible 1,148, invalid 4, existing 0, duplicates 0.
2. `POST /api/facilities/import/execute` with `{"confirmationToken":"CONFIRM_IMPORT"}` → **inserted 1,148**.
3. `GET /api/facilities/admin/pending?size=1` → **1,148 pending**.
4. `GET /api/facilities?size=1` (public) → **0 approved** (unverified records are correctly not public).
5. Re-run dry-run → eligible 0, existing source-ID matches 1,148 (idempotent; no duplicates).

The 4 rejected rows have `contact_phone` values longer than the `contact_phone` column (40 chars). The importer now rejects them explicitly (reported as invalid) instead of aborting the whole transaction; the source CSV is unchanged and those rows can be cleaned and imported later.

**Blood-bank candidates:** not imported. The source (`wbhealthresult.in`) is unverified, two rows have malformed verification values, and no blood-bank import pipeline exists in the backend.

## 6. Coverage statement

West Bengal coverage has **not** been established as complete. The files contain 1,158 hospital candidates across 20 raw district labels and 87 blood-bank candidates across 29 raw labels, all unverified, with no coordinates. 1,148 hospitals are imported as PENDING and **0 are publicly visible** until an administrator verifies them. Do not claim 100% coverage.
