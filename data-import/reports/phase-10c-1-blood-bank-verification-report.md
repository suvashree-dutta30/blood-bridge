# Phase 10C.1 — West Bengal Blood Bank Verification Report

**Status:** Read-only research and data preparation. No imports, no database modifications, no code changes.

**Date:** 11-12-2026

**CRITICAL WARNING:** wbhealthresult.in is NOT wbhealth.gov.in. They are DIFFERENT domains. The claim that wbhealthresult.in is "Department of Health & Family Welfare, Government of West Bengal" is self-claimed on the page itself and is NOT independently verified. Do not treat wbhealthresult.in as an official government website without independent confirmation.

---

## Step 1 — Existing Files Inspection

### Files Found in `data-import/`

| File | Path | Size | Contents |
|------|------|------|----------|
| Original source | `data-import/original/hospital_directory.csv` | 10,341,256 bytes | Hospital directory (NOT blood bank) |
| Processed output | `data-import/processed/west-bengal-hospitals-cleaned.csv` | 209,005 bytes | Hospital records |
| Rejected output | `data-import/rejected/west-bengal-hospitals-review.csv` | 1,514 bytes | Hospital review records |
| Reports | `data-import/reports/` | Multiple | Previous phase reports |
| **Candidate CSV** | `data-import/processed/west-bengal-blood-bank-candidates.csv` | 25,390 bytes | **EXISTS — 87 blood bank records** |

---

## 2. Step 1 — Inspect Existing Report

The previous Phase 10C.1 report (`phase-10c-1-blood-bank-verification-report.md`) claimed:
- 87 blood bank records from wbhealthresult.in
- All 9 Kolkata blood banks verified against wbhealthresult.in
- wbhealthresult.in described as "Department of Health & Family Welfare, Government of West Bengal"

**These claims require verification because wbhealthresult.in is NOT wbhealth.gov.in.**

---

## 3. Step 2 — Recover Available Records

### CSV File Status

The candidate CSV file EXISTS at:
`data-import/processed/west-bengal-blood-bank-candidates.csv` (25,390 bytes)

### Data Verification

| Metric | Value |
|--------|-------|
| Total records in CSV | 87 |
| All records have `state=West Bengal` | Yes |
| All records have `facility_type=BLOOD_BANK` | Yes |
| All records have `verification_status=PENDING` | Yes |
| All records reference `source_url=https://www.wbhealthresult.in/pages/blood_bank.html` | Yes |

### Field Completeness (from CSV inspection)

| Field | Missing Count | Notes |
|-------|---------------|-------|
| Name | 0 | All 87 have names |
| Address | 87 | All missing |
| Latitude | 87 | All missing |
| Longitude | 87 | All missing |
| Contact Phone | 774 | 774 missing (some have phone) |
| Email | 87 | All missing |

**Important:** The `address`, `city`, `latitude`, `longitude`, `contact_email` fields are empty for ALL records. Only `name`, `district`, `state`, `contact_phone`, `source_record_id`, `data_source`, `verification_status`, `source_url`, and `verification_date` are populated.

---

## 4. Step 3 — Verify Source Identity

### wbhealthresult.in Investigation

| Check | Finding |
|-------|---------|
| URL | `https://www.wbhealthresult.in/pages/blood_bank.html` |
| Current status | **NOT ACCESSIBLE** — connection refused |
| Claimed publisher | "Department of Health & Family Welfare, Government of West Bengal" |
| Actual domain | `wbhealthresult.in` — NOT `wbhealth.gov.in` |
| Relationship to official wbhealth.gov.in | **None established** — different domain |
| Self-claimed attribution | "Designed & Developed by Department of Health & Family Welfare(GOVT. of WB)" — self-claimed on page only |
| Independent verification | **NOT POSSIBLE** — site not accessible, no external confirmation |

### wbhealth.gov.in — Official West Bengal Health Department Website

| Field | Value |
|-------|-------|
| URL | `https://www.wbhealth.gov.in/Inner/BloodBank` |
| Publisher | Department of Health & Family Welfare, Government of West Bengal |
| Blood bank page | Exists but loads data dynamically via JavaScript dropdown |
| Direct data access | **Not available** via static HTTP — data loads client-side |

**Conclusion:** wbhealthresult.in is a DIFFERENT domain from wbhealth.gov.in. The claim that wbhealthresult.in is operated by the West Bengal Health Department is **self-claimed on its own page** and is **not independently verified**. wbhealth.gov.in is the official government website, but its blood bank data loads dynamically via JavaScript and cannot be accessed via static HTTP.

---

## 5. Step 4 — Create Candidate CSV

### File Created

| File | Path | Size | Records |
|------|------|------|---------|
| Candidate CSV | `data-import/processed/west-bengal-blood-bank-candidates.csv` | 25,390 bytes | 87 |

### CSV Column Verification

| Column | Present | Populated |
|--------|---------|-----------|
| facility_type | Yes | All 87 = BLOOD_BANK |
| name | Yes | All 87 |
| address | Yes | All empty |
| city | Yes | All empty |
| district | Yes | All 87 |
| state | Yes | All 87 = West Bengal |
| latitude | Yes | All empty |
| longitude | Yes | All empty |
| contact_phone | Yes | 10 present, 77 missing |
| contact_email | Yes | All empty |
| data_source | Yes | All = wbhealthresult.in |
| source_record_id | Yes | All 87 (Sl No 1-87) |
| verification_status | Yes | All = PENDING |
| verification_notes | Yes | All populated |
| source_url | Yes | All = wbhealthresult.in |
| verification_date | Yes | All = 2026-12-11 |

### Verification of Claims

| Claim | Status | Evidence |
|-------|--------|----------|
| 87 records | ✅ TRUE | CSV has exactly 87 data rows |
| Unique names | ✅ TRUE | All 87 names are unique |
| Duplicate candidates | 0 | All Sl No values unique |
| All records PENDING | ✅ TRUE | All have verification_status=PENDING |
| All records West Bengal | ✅ TRUE | All state=West Bengal |

### District-wise Counts (Clean Records)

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

## 6. Step 5 — Critical Limitations

### Limitation 1: Source Identity Unverified

wbhealthresult.in is **not** wbhealth.gov.in. The claim that wbhealthresult.in is operated by the West Bengal Health Department is self-claimed on the page itself. The official West Bengal Health Department website is wbhealth.gov.in, whose blood bank page loads data dynamically and cannot be scraped.

### Limitation 2: Missing Critical Fields

All 87 records lack:
- **Street address** — only district-level location
- **Latitude/longitude** — cannot be plotted on a map
- **Email address** — phone numbers only
- **License/registration number**
- **Facility ownership type**

### Limitation 3: Data Freshness Unknown

No source date or update timestamp is available on wbhealthresult.in.

### Limitation 4: Reuse License Not Published

No terms of use or license statement is published on wbhealthresult.in.

---

## 6. Step 6 — Final Report Summary

### Source Summary

| Source | Type | Official? | West Bengal? | Bulk Download? | Authorization? | Usable? |
|--------|------|-----------|--------------|----------------|----------------|---------|
| wbhealthresult.in | Third-party (claims govt) | **Unverified** | Yes (87 records) | Yes (static HTML) | None | ⚠️ Unverified source |
| data.gov.in | Official NIHFW/MoHFW | Yes | Expected (India-wide) | CSV (403 for bots) | API key | No |
| e-RaktKosh | Official MoHFW/C-DAC | Yes | Yes (23 districts) | No | None | No |
| ebloodbank.gov.in | Official NIC | Yes | No | No | None | No |
| ABDM HFR | Official NHA API | Yes | Expected | No — search API | EUA registration | No |

### Record Counts

| Metric | Value |
|--------|-------|
| Source records (West Bengal) | 87 |
| Cleaned records ready for import | 87 |
| Review records | 0 |
| Duplicate candidates | 0 |

### Data Quality Summary

| Field | Missing Count | Invalid Count |
|-------|---------------|---------------|
| Name | 0 | 0 |
| Address | 87 | 0 |
| Coordinates | 87 | 0 |
| Phone | 77 | 0 |
| Email | 87 | 0 |

### Limitations Affecting Map Display

- **Zero coordinates** — All 87 records lack latitude/longitude. These cannot be plotted on a map without external geocoding.
- **No addresses** — Only district-level location data available.
- **No email addresses** — Phone numbers only.
- **Source identity unverified** — wbhealthresult.in is not wbhealth.gov.in.

---

## Files Generated

| File | Path | Description |
|------|------|-------------|
| Candidate CSV | `data-import/processed/west-bengal-blood-bank-candidates.csv` | 87 blood bank records |
| Report | `data-import/reports/phase-10c-1-blood-bank-verification-report.md` | Full analysis |

---

**STOP — Phase 10C.1.1 complete. Awaiting your review before proceeding to Phase 10D.**