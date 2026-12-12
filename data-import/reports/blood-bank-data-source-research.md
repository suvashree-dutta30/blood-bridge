# Blood Bank Data Source Research — West Bengal

**Status:** Read-only research. No access controls bypassed, no scraping, no large downloads, no database or code changes.

## 1. Official e-RaktKosh Website (MoHFW / CDAC)

**URL:** `https://eraktkosh.mohfw.gov.in/`  
**Developer:** Centre for Development of Advanced Computing (C-DAC) for Ministry of Health and Family Welfare, Govt of India

### Publicly accessible features
- **Blood Bank Directory** — state + district selector, lists government and other blood banks with name, address, phone, email, category, distance (km), type. Accessible via `/eraktkoshPortal/#/publicPages/bloodBankDirectory`.
- **Blood Availability Search** — live stock search by blood group and component. Accessible via `/eraktkoshPortal/#/publicPages/bloodAvailabilitySearch`.
- **Nearest Blood Bank / Blood Storage Unit** — state + district search with results table (S.No., Name, Address, Phone, Email, Category, Distance, Type). Accessible via `/BLDAHIMS/bloodbank/nearbyBBRed.cnt`.

### Coverage
- More than 2,800 blood banks from 36 States and UTs across India.
- West Bengal is covered; 23 West Bengal districts are listed in the spatial crosswalk (Alipurduar, Bankura, Birbhum, Dakshin Dinajpur, Darjeeling, Hooghly, Howrah, Jalpaiguri, Jhargram, Kalimpong, Kolkata, Murshidabad, Nadia, North 24 Parganas, Paschim Barddhaman, Paschim Medinipur, Purba Barddhaman, Purba Medinipur, Purulia, South 24 Parganas, Uttar Dinajpur, etc.).

### Bulk download / API
- The public portal is an Angular SPA; the directory is interactive (state/district dropdowns). No direct bulk CSV/Excel download link was found on the public pages.
- Live stock data is shown per blood bank after selecting state/district — not a bulk export.
- **Authorization:** Not required to browse the public portal, but no bulk download endpoint is publicly documented.

## 2. data.gov.in — Open Government Data (OGD) Platform

**Dataset:** "Blood Bank Directory (National Health Portal)"  
**Publisher:** National Institute of Health and Family Welfare (NIHFW), Ministry of Health and Family Welfare  
**URL:** `https://www.data.gov.in/catalog/blood-bank-directory-national-health-portal`  
**License:** Government Open Data License - India (NDSAP)

### Key facts
- **Rows:** 2,823 blood bank records
- **Published:** 18/09/2015
- **Last updated by source:** 12/07/2022 (July 2022)
- **Sectors:** Health and Family Welfare
- **Groups:** Directory Services

### Available fields (per data.gov.in description and indiadigital.org mirror)
| Field | Notes |
|-------|-------|
| Blood bank name | ✅ |
| Address | ✅ |
| District | ✅ (implied by state/city-wise listing) |
| State | ✅ |
| Contact number (landline/helpline) | ✅ |
| Email address | ✅ (personal mobile numbers and officer names removed by third-party mirrors) |
| Website link | ✅ |
| Area pincode | ✅ |
| Geo location / map position | ✅ |
| Category (Govt./Charitable/Voluntary) | ✅ |
| Hours of operation | ✅ |
| Component and apheresis facilities | ✅ |

### Bulk download / API
- data.gov.in provides CSV/Excel/resource downloads via its resource pages, but automated fetching returned **403 Forbidden** — the site blocks non-browser user agents or requires an API key for programmatic access.
- A data.gov.in API key is required for programmatic access (per dvcoolarun/Hospitals_Data GitHub repo: "you must need to generate API key from the data.gov.in to use Particular API").
- **Authorization:** Browser download appears open under Government Open Data License; programmatic/API access requires registration and an API key.

## 3. ABDM Unified Health Interface (UHI) — Blood Bank Discovery

**URL:** `https://docs.abdm.gov.in/docs/uhi/v1/services/blood-bank`  
**Service owner:** National Health Authority (NHA)  
**Registered HSPA:** e-RaktKosh

### How it works
- EUA (End User Application) sends `POST /api/v1/uhi/search` to the UHI Gateway with blood group, component, and location (GPS+radius OR state+district).
- Gateway routes to registered Blood Bank HSPA(s) (currently only e-RaktKosh).
- HSPA responds asynchronously via `on_search` to the EUA's public callback URL.
- Returns blood bank name, type, address, GPS, city, district, state, phone, email, component, and stock availability (Available/NotAvailable + unit count).

### Authorization requirements
- **Requires authorization.** Must register as an EUA with NHA, obtain `consumer_id`, provide a public HTTPS `consumer_uri` callback, and sign every call with an Ed25519 key pair.
- Sandbox integration then sign-off required before production use.
- Not a simple bulk download — it's a real-time discovery API.

### Fields returned per blood bank
- `providers[].descriptor.name` — blood bank name
- `providers[].descriptor.short_desc` — type (Govt./Charitable/Vol)
- `providers[].location.address`, `.city.name`, `.district.name`, `.state.name`, `.gps`
- `providers[].contact.phone`, `.contact.email`
- `providers[].items[].descriptor.name` — blood group
- `providers[].items[].quantity.count` — units available
- `providers[].fulfillments[].type` — Available / NotAvailable

## 4. Spatial India — eRaktKosh Blood Bank Registry (third-party crosswalk)

**URL:** `https://spatialindia.com/datasets/eraktkosh`  
**Publisher:** Spatial India (compiles CDAC/MoHFW eRaktKosh data)  
**Published:** 2024  
**Coverage:** 808 districts, including all 23 West Bengal districts

### Indicator
- "Blood Banks per Lakh" — licensed blood banks and blood centres per 1 lakh population, mapped to districts.
- Caveat: Assam not covered; rate uses Census 2011 population.

### Bulk download / API
- Free to explore in-browser; **full downloads require a paid plan**.
- Has MCP & Data API (new) but pricing applies.
- No licence terms published for the underlying eRaktKosh registry; none prohibit reuse.

## 5. Other Sources (third-party)

| Source | Details | Authorization |
|--------|---------|---------------|
| AIKosh (aikosh.indiaai.gov.in) | "Blood Bank Directory (updated till last month)" dataset | Requires login/profile fetch |
| Kaggle (sachinprabhu007/blood-bank-directory-india) | Third-party CSV | Rate-limited; third-party |
| GitHub: dvcoolarun/Hospitals_Data | Django app using data.gov.in API | Needs data.gov.in API key |
| GitHub: jonathanold/blood-donations-india | Scrapers for eRaktKosh and Odisha | Third-party scraping scripts |
| GitHub: atmajitg/bloodbanks | blood-banks_raw.csv | Third-party CSV |
| GitHub: ramSeraph/indian_facilities | Health facilities release | Third-party |

## 6. Limitations and Data Freshness

| Source | Limitation | Freshness |
|--------|-----------|-----------|
| data.gov.in Blood Bank Directory | Last updated **12 July 2022** — over 4 years old. Phone numbers/addresses may have changed. | Stale (July 2022) |
| e-RaktKosh public portal | Interactive SPA; no bulk download; directory view is state/district-filtered but not exportable | Live for stock; directory freshness unknown |
| ABDM UHI API | Requires EUA registration, Ed25519 keys, sandbox sign-off; counts are indicative, not guaranteed real-time | Near real-time for stock (varies by bank) |
| Spatial India | Full downloads behind paid plan; only per-lakh indicator freely available | 2024 |

**Recommendation:** For live stock, use e-RaktKosh. For a static directory, the data.gov.in July 2022 snapshot is the only official bulk dataset, but it is stale. For West Bengal specifically, all 23 districts are represented in e-RaktKosh.

## 7. Existing Project Blood Bank Datasets

**No blood bank dataset files exist in the project.**

Search of `C:\Users\sanch\OneDrive\Documents\BloodBridge` for CSV files returned only:
- `data-import/original/hospital_directory.csv` (10.3 MB — hospital directory, not blood bank)

All blood bank-related items in the project are Java source code (entity, DTO, controller, service, repository) in the `blood-donation/` Spring Boot module, plus the C backend `bloodbridge-c/src/handlers/blood_bank.c`. There is **no blood bank CSV/Excel dataset** present.

### Existing bb_hospitals table (backend entity)
Columns include: id, user_id, name, registration_number, address, city, state, latitude, longitude, contact_phone, contact_email, beds, verification_status, created_at.  
Note: `district` and `data_source` columns are **not** present — gaps for CSV import.

---

**Report saved:** `data-import/reports/blood-bank-data-source-research.md`  
**No modifications made** to any project files, database, or CSV files.  
**No downloads or imports performed.**  
**Awaiting your approval before any import work.**