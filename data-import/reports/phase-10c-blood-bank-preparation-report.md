# Phase 10C — West Bengal Blood Bank Data Research and Preparation Report

**Status:** Read-only research and data preparation assessment. No imports, no database modifications, no code changes.

**Date:** 11-12-2026

---

## 1. Step 1 — Existing Data Inspection

### Directories Inspected

| Directory | Path | Contents |
|-----------|------|----------|
| Original source | `data-import/original/` | `hospital_directory.csv` only |
| Processed output | `data-import/processed/` | `west-bengal-hospitals-cleaned.csv` (hospital only) |
| Rejected output | `data-import/rejected/` | `west-bengal-hospitals-review.csv` (hospital only) |
| Reports | `data-import/reports/` | `blood-bank-data-source-research.md`, `existing-hospital-schema.md`, `hospital-csv-analysis.md`, `process-wb-hospitals.ps1`, `phase-10b-hospital-preparation-report.md` |

### Finding

**No blood bank dataset file exists anywhere in the project.** The only CSV file in the project is the hospital directory CSV (`hospital_directory.csv`, 10,341,256 bytes, 30,273 records total, 1,164 West Bengal records). No blood bank CSV, Excel, JSON, or other structured dataset exists locally.

---

## 2. Step 2 — Research of Official Sources

### Source 1: e-RaktKosh (MoHFW / C-DAC)

| Field | Value |
|-------|-------|
| URL | `https://eraktkosh.mohfw.gov.in/` |
| Publisher | Centre for Development of Advanced Computing (C-DAC) for Ministry of Health and Family Welfare (MoHFW) |
| Coverage | 2,800+ blood banks across 36 States and UTs |
| West Bengal coverage | Yes — all 23 West Bengal districts represented |
| Bulk download | **Not available** — Interactive Angular SPA only; no bulk CSV/Excel export endpoint |
| API | Not publicly documented for bulk download |
| Authorization | None required to browse portal; no bulk export endpoint exists |
| Data freshness | Live blood stock search available; directory freshness unknown |

**Assessment:** Cannot be used for bulk data extraction. The portal is interactive (state/district dropdowns) with no programmatic export. No scraping permitted per project constraints.

---

### Source 2: data.gov.in — Blood Bank Directory (National Health Portal)

| Field | Value |
|-------|-------|
| URL | `https://www.data.gov.in/catalog/blood-bank-directory-national-health-portal` |
| Publisher | National Institute of Health and Family Welfare (NIHFW), Ministry of Health and Family Welfare |
| License | Government Open Data License - India (NDSAP) |
| Published | 18/09/2015 |
| Last updated by source | 12/07/2022 (July 2022) |
| Total records | 2,823 blood bank records (India-wide) |
| West Bengal coverage | Expected (India-wide dataset) |
| Fields | Blood bank name, address, district, state, contact number, email, website, pincode, geo location, category, hours, facilities |

**Bulk download / API access:**
- data.gov.in provides CSV/Excel/resource downloads via its resource pages
- **Automated fetching returns HTTP 403 Forbidden** — the site blocks non-browser user agents or requires an API key for programmatic access
- The CKAN API endpoint (`/api/3/action/package_show?id=blood-bank-directory-updated-till-last-month`) also returns 403
- A data.gov.in API key is required for programmatic access (per third-party GitHub repositories referencing this dataset)

**Assessment:** The dataset exists and likely contains West Bengal records, but automated download is blocked (HTTP 403). Manual browser download may be possible but cannot be performed by automated tools per project constraints. No direct download link could be obtained.

---

### Source 3: ebloodbank.gov.in — e-BloodBank (NIC)

| Field | Value |
|-------|-------|
| URL | `https://ebloodbank.gov.in/ebbsso/bloodbanks` |
| Publisher | National Informatics Centre (NIC), Govt of India |
| Build No | 3.0.1.003, Updated 20 December 2023 |
| States covered | Andhra Pradesh (202), Karnataka (50), Tripura (13), Jammu & Kashmir (2) |
| **West Bengal coverage** | **NO** — West Bengal is NOT in the list of onboarded states |
| Columns | Sl No, State, District, Blood Bank, License no, Address, Nodal Officer |
| Data loading | JavaScript-rendered table (cannot be scraped) |

**Assessment:** West Bengal is NOT covered by this portal. Cannot be used.

---

### Source 4: ABDM Health Facility Registry (HFR)

| Field | Value |
|-------|-------|
| URL | `https://docs.abdm.gov.in/docs/hiecm/v3/api/m4/endpoints/...` |
| Publisher | National Health Authority (NHA), Ayushman Bharat Digital Mission |
| Coverage | National facility registry |
| API type | REST API requiring bearer token authorization |
| Authorization required | **Yes** — EUA registration, consumer_id, Ed25519 signing keys, sandbox sign-off |
| Bulk download | **No** — Search API only, paginated results |
| West Bengal coverage | National (includes WB if facilities are registered) |

**Assessment:** Requires formal authorization (EUA registration, sandbox integration, sign-off). Not a simple bulk download. Not suitable for one-time data collection without prior authorization.

---

### Source 5: Spatial India — eRaktKosh Blood Bank Registry (Third-Party)

| Field | Value |
|-------|-------|
| URL | `https://spatialindia.com/datasets/eraktkosh` |
| Publisher | Spatial India (third-party compilation of CDAC/MoHFW eRaktKosh data) |
| Published | 2024 |
| Coverage | 808 districts, including all 23 West Bengal districts |
| Bulk download | **Behind paid plan** — free to explore in-browser; full downloads require paid subscription |
| API | MCP & Data API available but requires paid plan |

**Assessment:** Third-party source; full downloads behind paywall. Not usable without payment.

---

### Source 6: Other Third-Party Sources

| Source | Details | Authorization |
|--------|---------|---------------|
| AIKosh (aikosh.indiaai.gov.in) | "Blood Bank Directory (updated till last month)" dataset | Requires login/profile fetch |
| Kaggle (sachinprabhu007/blood-bank-directory-india) | Third-party CSV | Rate-limited; third-party |
| GitHub: dvcoolarun/Hospitals_Data | Django app using data.gov.in API | Needs data.gov.in API key |
| GitHub: jonathanold/blood-donations-india | Scrapers for eRaktKosh and Odisha | Third-party scraping scripts |
| GitHub: atmajitg/bloodbanks | blood-banks_raw.csv | Third-party CSV |
| GitHub: ramSeraph/indian_facilities | Health facilities release | Third-party |

**Assessment:** All are third-party sources, not official government data. None are suitable for production use without verification.

---

## 3. Step 3 — Search for Existing Local Datasets

**Result: No blood bank dataset file exists in the project.**

The only CSV file in the `data-import/` directory is:

| File | Path | Size | Content |
|------|------|------|---------|
| `hospital_directory.csv` | `data-import/original/hospital_directory.csv` | 10,341,256 bytes | Hospital directory (NOT blood bank) |

No blood bank CSV, Excel, JSON, or other structured dataset exists in the project.

**No local blood bank dataset is available.**

---

## 4. Step 4 — Data Preparation

**Result: No data preparation performed.**

No authorized, downloadable blood bank dataset for West Bengal is available. The following sources were evaluated and found unsuitable:

| Source | Reason Not Usable |
|--------|-------------------|
| e-RaktKosh | Interactive SPA only; no bulk download endpoint |
| data.gov.in | HTTP 403 for automated access; API key required |
| ebloodbank.gov.in | West Bengal not covered (only AP, Karnataka, Tripura, J&K) |
| ABDM HFR | Requires EUA registration, signing keys, sandbox sign-off |
| Spatial India | Full downloads behind paid plan |
| Third-party GitHub/Kaggle | Not official government data |

**Conclusion:** No CSV file was created. No blood bank data was prepared for import.

---

## 5. Step 5 — Duplicate Analysis

**Result: Not performed.**

No blood bank dataset exists locally, so no duplicate analysis was possible.

---

## 6. Step 6 — Final Report

### Sources Investigated

| # | Source | Type | Official? | West Bengal? | Bulk Download? | Authorization? |
|---|--------|------|-----------|--------------|----------------|----------------|
| 1 | e-RaktKosh (eraktkosh.mohfw.gov.in) | Official MoHFW/C-DAC portal | Yes | Yes (23 districts) | No | None to browse, no export |
| 2 | data.gov.in Blood Bank Directory | Official NIHFW/MoHFW dataset | Yes | Expected (India-wide) | CSV/Excel via resource page (403 for bots) | API key for programmatic |
| 3 | ebloodbank.gov.in | Official NIC portal | Yes | **No** | Interactive SPA | None |
| 4 | ABDM Health Facility Registry | Official NHA API | Yes | Expected | No — search API only | EUA registration, Ed25519 keys, sandbox sign-off |
| 5 | Spatial India | Third-party compilation | No | Yes (808 districts) | Behind paid plan | Paid plan |
| 6 | Third-party GitHub/Kaggle | Third-party | No | Varies | Varies | Varies |

### Sources Accessible vs. Inaccessible

| Accessible | Inaccessible (for automated bulk download) |
|------------|---------------------------------------------|
| e-RaktKosh portal (browse only) | data.gov.in Blood Bank Directory (HTTP 403) |
| ebloodbank.gov.in (browse only, WB not covered) | Spatial India full downloads (paid) |
| ABDM HFR API (requires authorization) | Third-party sources (not official) |

### Access Permissions and Restrictions

- **data.gov.in**: Released under Government Open Data License - India (NDSAP). Programmatic access requires API key registration. Automated scraping returns HTTP 403.
- **e-RaktKosh**: No authentication required to browse, but no bulk export endpoint exists. Interactive portal only.
- **ABDM HFR**: Requires EUA registration with NHA, public HTTPS callback URL, Ed25519 signing key pairs, sandbox integration, and sign-off before production use.
- **Spatial India**: Full downloads require paid subscription plan.

### Whether a Usable Official Dataset Was Obtained

**No.** No authorized, downloadable blood bank dataset for West Bengal was obtained.

### Record Counts

| Metric | Value |
|--------|-------|
| Total records in source | N/A (no source dataset obtained) |
| Total West Bengal records | N/A |
| Cleaned record count | 0 |
| Review record count | 0 |
| Duplicate candidate count | 0 |

### Missing Data Summary

| Field | Missing Count |
|-------|---------------|
| Names | N/A |
| Addresses | N/A |
| Coordinates | N/A |
| Phone numbers | N/A |
| Emails | N/A |
| Invalid coordinates | N/A |

### District-wise Record Counts

Not applicable — no West Bengal blood bank dataset was obtained.

### Limitations Affecting Map Display

- No blood bank dataset is available for West Bengal, so no blood bank markers can be displayed on the map from official data.
- The only available data source (data.gov.in) requires manual browser download and API key for programmatic access.
- e-RaktKosh has live data but no bulk export.
- ebloodbank.gov.in does not cover West Bengal.

### Confirmation That No Hospital Data Was Modified

**Confirmed.** No hospital data, CSV files, or Phase 10B outputs were modified.

---

## 7. What Is Needed to Continue

To proceed with blood bank data import for West Bengal, one of the following is required:

1. **data.gov.in API key**: Register for a data.gov.in API key to programmatically download the Blood Bank Directory dataset (2,823 rows, India-wide). Filter for West Bengal records after download.

2. **Manual download from data.gov.in**: Manually download the Blood Bank Directory CSV from the data.gov.in resource page via browser, then place it in `data-import/original/` for processing.

3. **e-RaktKosh manual data entry**: Manually extract West Bengal blood bank data from the e-RaktKosh portal's interactive interface (not recommended for large datasets).

4. **ABDM HFR EUA registration**: Register as an End User Application with NHA to access the HFR API for facility search by state/district.

---

**No files were created (no CSV, no report modifications beyond this document). No imports were performed. No database changes were made.**

**Awaiting your approval** before proceeding to any data import step.