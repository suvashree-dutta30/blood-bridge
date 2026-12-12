# Phase 10C — West Bengal Health Directory Assessment

**Status:** Read-only research and verification. No imports, no database modifications, no code changes.

**Date:** 11-12-2026

**Websites Inspected:**
- `https://wbhealthinformation.org/` (West Bengal Health Information portal)
- `https://eraktkosh.mohfw.gov.in/` (e-RaktKosh, MoHFW official portal)

---

## 1. Inspection of wbhealthinformation.org

### Blood Bank Section Found

The West Bengal Health Information portal (`wbhealthinformation.org`) contains a blood bank directory section on its homepage with a table of blood banks.

### Blood Bank Records Found

| Sl | District | Name of the Blood Bank | Blood Bank Incharge |
|----|----------|------------------------|---------------------|
| 1 | Kolkata | Institute of Blood Transfusion Medicine & Immuno Haematology (Central Blood Centre) – BCSU | Dr. Swapan Saren, Director – 033 2351 0620 |
| 2 | Kolkata | SSKM Hospital Blood Centre – BCSU | Dr. Pratik Dey, MOIC – 033 2204 1233 |
| 3 | Kolkata | Calcutta Medical College & Hospital Blood Centre – BCSU | Dr. Biswajit Haldar, MOIC – 9433737234/9432168577 |
| 4 | Kolkata | R.G. Kar Medical College & Hospital Centre – BCSU | Dr. Malay Ghosh, MOIC – 6291661411 |
| 5 | Kolkata | N.R.S. Medical College & Hospital Blood Centre – BCSU | Dr. Dilip Kumar Panda, MOIC – 6291372390 |
| 6 | Kolkata | Calcutta National Medical College & Hospital Centre – BCSU | Dr. Bibhas Biswas, MOIC – 9830064024/8981608604 |
| 7 | Kolkata | Dr.B.C.Roy PGIPS Blood Centre – BCSU | Dr. Sukumar Dutta, MOIC – 9432305174 |
| 8 | Kolkata | ESI Hospital, Maniktala Blood Centre – BCSU | Dr.Md Azharuddin, MOIC – 9932116714 |
| 9 | Kolkata | Chittaranjan National Cancer Institute Blood Centre | Dr. Smita Gupta, MOIC – 033 2476-5101, Ext. 363 |

**Total records found:** 9 blood banks  
**District coverage:** Kolkata only (all 9 records are from Kolkata district)  
**Other West Bengal districts:** None listed — no records from any other West Bengal district (e.g., Bardhaman, Howrah, Hooghly, North 24 Parganas, South 24 Parganas, Nadia, Murshidabad, Malda, Cooch Behar, Jalpaiguri, Alipurduar, Darjeeling, Purulia, Bankura, Birbhum, Purba Medinipur, Paschim Medinipur, Jhargram, Kalimpong, Uttar Dinajpur, Dakshin Dinajpur)

### Data Fields Available

| Field | Present in wbhealthinformation.org |
|-------|-----------------------------------|
| Serial number | Yes |
| District | Yes (Kolkata for all entries) |
| Blood bank name | Yes |
| Contact person (Incharge) | Yes |
| Contact phone | Yes (mobile/landline) |
| Email | No |
| License/registration number | No |
| Address | No |
| Latitude/longitude | No |
| Facility type | No |
| Verification status | No |
| Source date | No |

---

## 3. Step 2 — Comparison with e-RaktKosh

### e-RaktKosh Portal Inspection

**URL:** `https://eraktkosh.mohfw.gov.in/`

**Status:** Interactive Angular SPA (Single Page Application)

**Findings:**
- The portal loads blood bank directory data dynamically via JavaScript
- The page loads shell HTML without any blood bank data in the static HTML
- The "Nearest Blood Bank/Blood Storage Unit" page (`/BLDAHIMS/bloodbank/nearbyBBRed.cnt`) has state/district dropdown filters that require JavaScript to populate
- The "Blood Bank Directory" page (`/eraktkoshPortal/#/publicPages/bloodBankDirectory`) is also a client-side routed Angular route
- No static HTML data is available for scraping

**Comparison Result:** Cannot directly cross-reference wbhealthinformation.org blood banks against e-RaktKosh data because e-RaktKosh data is not available in static HTML. It requires JavaScript execution and user interaction (state/district selection) to load data.

**Conclusion on Cross-Verification:** Cannot independently verify whether the 9 wbhealthinformation.org blood bank entries exist in e-RaktKosh, as e-RaktKosh data is not accessible in static HTML form.

---

## 4. Step 3 — Data Availability and Reuse Terms

### wbhealthinformation.org

| Aspect | Finding |
|--------|---------|
| Source type | Third-party informational website (not an official government portal) |
| Owner | Powered by Digital4Doc (based on footer text) |
| Reuse terms | No license terms, terms of use, or data reuse policy found on the page |
| Source dates | No source dates or update timestamps visible |
| Data freshness | Unknown — no date stamps on blood bank listings |
| Contact | No contact email or website for individual blood banks |

### Reuse Permission Status

**Cannot be confirmed.** The wbhealthinformation.org website does not publish:
- A license statement
- Terms of use for data reuse
- Attribution requirements
- Source attribution for the blood bank data

Without an explicit open data license (such as Government Open Data License - India), the data cannot be assumed to be reusable for import into the BloodBridge project.

---

### e-RaktKosh (MoHFW Official Portal)

| Field | Value |
|-------|-------|
| Publisher | Centre for Development of Advanced Computing (C-DAC) for Ministry of Health and Family Welfare (MoHFW), Government of India |
| Data type | Official government blood bank directory |
| Reuse terms | Not explicitly stated on the portal |
| License | Not explicitly stated |

**Assessment:** e-RaktKosh is an official government source but no explicit open data license is published. Bulk download is not available (interactive SPA only).

---

## 4. Step 3 — Independent Verification Against e-RaktKosh

**Status: Not possible.**

e-RaktKosh data is loaded dynamically via JavaScript and cannot be accessed in static HTML format. The blood bank directory requires:
1. User interaction (selecting state and district from dropdown menus)
2. JavaScript execution to fetch and display results
3. No static data endpoint available

Therefore, it is **not possible** to independently verify whether the 9 blood bank entries from wbhealthinformation.org appear in e-RaktKosh.

**Note:** Some of the blood bank names on wbhealthinformation.org (e.g., SSKM Hospital Blood Centre, Calcutta Medical College & Hospital Blood Centre, N.R.S. Medical College & Hospital Blood Centre) are well-known government hospitals in Kolkata that would likely appear in e-RaktKosh, but this cannot be confirmed without direct access to e-RaktKosh data.

---

## 5. Data Quality and Completeness Assessment

### wbhealthinformation.org Blood Bank Data

| Data Element | Available | Complete | Notes |
|-------------|-----------|----------|-------|
| Blood bank name | Yes | Yes | All 9 records have names |
| District | Yes | Yes | All 9 records list "Kolkata" |
| Contact person (Incharge) | Yes | Yes | All records have an incharge name |
| Contact phone | Yes | Partial | Some have mobile, some landline, some both |
| Address | No | N/A | Not provided |
| Email | No | N/A | Not provided |
| License/registration number | No | N/A | Not provided |
| Latitude/longitude | No | N/A | Not provided |
| Facility type | No | N/A | Not provided |
| Verification status | No | N/A | Not provided |
| Source date/update timestamp | No | N/A | Not provided |
| Facility ownership type | No | N/A | Not provided |

### Limitations

1. **Only Kolkata district covered** — All 9 blood banks are from Kolkata. No other West Bengal districts are represented.
2. **No coordinates** — No latitude/longitude data, so these records cannot be plotted on a map without external geocoding.
3. **No email addresses** — Only phone numbers are provided.
4. **No addresses** — Only the district (Kolkata) is provided, not street addresses.
5. **No verification status** — No indication of whether these blood banks are currently operational or licensed.
6. **No source date** — No indication of when the data was last updated.
7. **No reuse license** — No terms of use or license statement for data reuse.

---

## 5. Step 4 — Conclusion on Data Usability

### Can wbhealthinformation.org blood bank data be used for BloodBridge?

**No, not without the following:**

| Requirement | Status |
|-------------|--------|
| Data reuse license | ❌ Not published |
| Source date/freshness | ❌ Not available |
| Coordinates for mapping | ❌ Not available |
| Address details | ❌ Not available |
| Email contact | ❌ Not available |
| Coverage beyond Kolkata | ❌ Only Kolkata district covered |

**Conclusion:** The wbhealthinformation.org blood bank directory cannot be used for import into BloodBridge because:
1. No reuse license is published
2. No source date or freshness information is available
3. No coordinates for mapping
4. Only Kolkata district covered (no other West Bengal districts)
5. Missing critical fields (address, email, license number)

### Can e-RaktKosh data be used?

**No, not without additional authorization.** e-RaktKosh is an official MoHFW portal but:
- No bulk download endpoint
- Interactive Angular SPA only
- No explicit open data license published
- Requires programmatic access that is blocked

---

## 6. Step 5 — Duplicate Analysis

**Not applicable.** No blood bank dataset exists locally to perform duplicate analysis against.

---

## 7. Step 6 — Conclusion

### Recommendation

**Do not import wbhealthinformation.org blood bank data into BloodBridge** because:

1. No reuse license is published
2. No source date/freshness information
3. All records lack coordinates (cannot be mapped)
4. All records lack street addresses
5. Only Kolkata district covered (no other West Bengal districts)
6. Missing critical fields (email, license number, verification status)

### Recommended Next Steps

To obtain West Bengal blood bank data for BloodBridge:

1. **data.gov.in API key:** Register for a data.gov.in API key to access the Blood Bank Directory dataset (2,823 rows, India-wide). Filter for West Bengal records after download.

2. **Manual download from data.gov.in:** Manually download the Blood Bank Directory CSV from the data.gov.in resource page via browser, then place it in `data-import/original/` for processing.

3. **ABDM HFR EUA registration:** Register as an End User Application with NHA to access the Health Facility Registry API for facility search by state/district.

4. **Contact WB State Blood Transfusion Council:** The West Bengal State Blood Transfusion Council may have an official list of blood banks in West Bengal that could be shared under proper authorization.

---

**No CSV files were created. No imports were performed. No database changes were made. No MySQL connection was attempted.**

**Awaiting your review before proceeding to Phase 10D.**