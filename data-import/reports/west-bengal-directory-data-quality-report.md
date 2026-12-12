# West Bengal Directory Data Quality Report

**Date:** 2026-12-12  
**Inputs (preserved, not modified):**
- `data-import/processed/west-bengal-hospitals-cleaned.csv`
- `data-import/processed/west-bengal-blood-bank-candidates.csv`

No records were imported into MySQL in this run (database credentials were not available in this environment). This report documents exactly what the candidate files contain so the import can be executed and verified through the existing admin import workflow once the database is reachable.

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

## 3. Data quality findings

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

## 4. Why no database import was performed

- The local MySQL instance requires a password that is not available in this environment (previously diagnosed as `Access denied ... using password: NO`). Credentials must never be requested or pasted into chat, and must not be committed.
- Without a reachable database, `POST /api/facilities/import/execute` (admin-only, confirmation-token protected) cannot run.

**Exact procedure once MySQL credentials are set locally (PowerShell):**
```powershell
# 1) Start backend with DB credentials only in the environment (never in files/Git)
$env:DB_PASSWORD = "<your-mysql-password>"   # do not commit
cd blood-donation
.\mvnw.cmd spring-boot:run
```
```powershell
# 2) Sign in as an administrator to obtain a bearer token (no secrets printed)
$login = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/login `
  -ContentType 'application/json' -Body (@{ email='admin@bloodbridge.org'; password='<admin-password>' } | ConvertTo-Json)
$headers = @{ Authorization = "Bearer $($login.accessToken)" }

# 3) Dry-run first (NO writes) using the configured CSV path
Invoke-RestMethod -Uri http://localhost:8080/api/facilities/import/dry-run -Headers $headers

# 4) Execute ONLY after reviewing the dry-run report
#    Required token per FacilityDirectoryImportConfirmRequest: CONFIRM_IMPORT
Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/facilities/import/execute `
  -Headers $headers -ContentType 'application/json' `
  -Body '{"confirmationToken":"CONFIRM_IMPORT"}'
```

## 5. Coverage statement

West Bengal coverage has **not** been established as complete. The files contain 1,158 hospital candidates across 20 raw district labels and 87 blood-bank candidates across 29 raw labels, all unverified, with no coordinates. Do not claim 100% coverage.
