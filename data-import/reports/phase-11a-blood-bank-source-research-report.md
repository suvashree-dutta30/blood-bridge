# Phase 11A — Official West Bengal Blood Bank Source Research

**Status:** Read-only research and verification. No imports, no database modifications, no code changes. No automated scraping/bypassing performed.

**Date:** 2026-12-12 (research/verification date)

**Scope:** Identify reliable and legally reusable blood-bank directory sources for West Bengal, document each source, and provide a clear recommendation.

---

## 1) Evidence reviewed (existing repo artifacts)

The following existing reports/files were inspected as the baseline for this phase:

- `data-import/reports/phase-10c-blood-bank-preparation-report.md` (2026-11-12 in file text; project notes)
- `data-import/reports/phase-10c-west-bengal-directory-assessment.md`
- `data-import/reports/phase-10c-1-blood-bank-verification-report.md`
- `data-import/reports/phase-10d-data-quality-review.md`
- `data-import/reports/phase-10d-1-verification-report.md`
- `data-import/reports/blood-bank-data-source-research.md`
- Candidate dataset: `data-import/processed/west-bengal-blood-bank-candidates.csv` (87 records; generated from third-party source per prior reports)
- Readiness artefact: `data-import/reports/phase-10d-import-readiness.csv`

**Key preserved facts from prior phases (must be respected):**
- The 87-row West Bengal blood-bank candidate list from `wbhealthresult.in` was treated as **NEEDS_VERIFICATION** / unverified in prior phases. **No import performed.**
- `wbhealthresult.in` is **not** `wbhealth.gov.in`. Any claim that `wbhealthresult.in` is the Department of Health & Family Welfare, Government of West Bengal is **self-claimed on that site only** and is **not independently verified** by this research.
- No blood-bank dataset files were found in `data-import/original/` prior to this phase (only `hospital_directory.csv` existed there).

---

## 2) Source-by-source documentation (required fields)

### Source A — e-RaktKosh (official MoHFW/C-DAC portal)

- **Official organization identity:** Centre for Development of Advanced Computing (C-DAC) for Ministry of Health and Family Welfare (MoHFW), Government of India (as stated on e-RaktKosh site materials).
- **Exact domain(s):** `https://eraktkosh.mohfw.gov.in/` (and related paths such as `/BLDAHIMS/bloodbank/*`, `/eraktkoshPortal/*` referenced in prior reports).
- **Dataset availability (bulk):** **No official bulk downloadable dataset found** in public portal pages inspected via prior research and web review. The portal is an interactive web application (Angular/JS-driven flows) for blood availability search, blood bank directory lookup, camps, etc.; no public “download CSV/Excel” bulk export for the full directory was identified.
- **Publication or update date:** Not explicitly published as a static dataset release date on public bulk-download pages (live system; directory/stock freshness varies by bank/system updates). Prior reports note: stock is presented as live/search-driven; directory freshness is not stated.
- **Geographic coverage:** National (India) per MoHFW/e-RaktKosh descriptions; prior reports indicate coverage across States/UTs and WB districts represented in listings (23 WB districts in crosswalks referenced earlier).
- **Download/API availability:** Public browsing is available. **No documented public bulk download endpoint**. Any programmatic/bulk use beyond normal portal use is not documented as a public open-data download; operational APIs (if any exist for integrators) are not presented here as a bulk open dataset.
- **Reuse licence and terms:** **No explicit open data licence/terms-of-reuse statement for bulk directory datasets** was identified on the public portal pages reviewed (prior reports and live page review did not surface a clear GODL/CC/open licence for exporting directory data). Absence of an explicit open licence means reuse rights are **not clearly granted** for redistribution/import into this project without authorization.
- **Whether automated access is permitted:** The portal is a public web application; however, **automated bulk scraping/crawling of interactive pages is not authorized by an explicit published policy** in the reviewed material. Project constraints also forbid scraping restricted/interactive extraction. **Do not scrape.**
- **Whether the data is independently verifiable:** Directory entries shown in the portal can be cross-checked interactively by a human (state/district selection). However, **no static, versioned bulk file is published for independent offline verification/audit** in the same way as a data.gov.in catalogue resource.

**Assessment (WB blood banks):** Useful as a **reference/verification source** (human checks) but **not a legally clear, bulk-reusable downloadable dataset** for automated import under explicit open terms.

---

### Source B — data.gov.in — Blood Bank Directory (National Health Portal) (NIHFW/MoHFW)

- **Official organization identity:** National Institute of Health and Family Welfare (NIHFW), Ministry of Health and Family Welfare, Government of India (publisher/owner as listed on catalogue pages). Ministry context: Ministry of Health and Family Welfare, Government of India (as stated in catalogue descriptions).
- **Exact domain:** `https://www.data.gov.in/` (catalogue entry historically referenced as: `https://www.data.gov.in/catalog/blood-bank-directory-national-health-portal`; direct fetch attempts from this research environment returned **HTTP 403** for that URL in prior checks in this repo’s notes and during this phase’s attempt, so availability of the live page could not be HTML-fetched here — see notes below).
- **Dataset availability:** Catalogue records indicate a **Blood Bank Directory (National Health Portal)** dataset (India-wide) containing fields such as name, address, district/state context, contact numbers, email, website, pincode, geo location, category, hours, facilities/components (as described in prior repo research and mirrored summaries). Prior repo research stated **~2,823 records** (India-wide snapshot context referenced in 2015 publication / 2022 update notes in earlier reports).
- **Publication or update date (as reported in prior repo research):** Published **18/09/2015**; last updated by source cited as **12/07/2022** (July 2022) in prior reports. **Current live catalogue timestamps must be confirmed on data.gov.in if/when accessible.**
- **Geographic coverage:** India-wide (includes West Bengal in expected coverage, subject to snapshot completeness/freshness).
- **Download/API availability:** data.gov.in typically provides resource downloads (CSV/Excel) via catalogue/resource pages and may offer APIs via data.gov.in developer APIs (requiring registration/key in practice for programmatic access, per third-party notes referenced earlier). **Automated/programmatic fetching was reported as blocked (HTTP 403)** in prior repo research for direct catalogue/API calls without proper access; this phase also observed **403** when attempting to fetch the catalogue URL. **Manual browser download may be possible** depending on site behaviour, but this research did **not** perform manual downloads outside repository constraints.
- **Reuse licence and terms:** Described in prior reports and widely referenced as published under **Government Open Data License - India (GODL / NDSAP)**. GODL permits use/adaptation/publication (including commercial/non-commercial, subject to terms) with **attribution** requirements (provider/source/license and attribution statement as per GODL). (See also GODL text references in web search results cited in this report context: Smart Cities GODL page, OGD platform pages, etc.) **Users must comply with GODL attribution and terms.**
- **Whether automated access is permitted:** **Not clearly permitted for unauthenticated automated scraping** based on observed **403** responses to automated HTTP fetches in this environment; programmatic access may require **data.gov.in API key/registration** and compliance with data.gov.in terms. **Do not bypass access controls (403).**
- **Whether the data is independently verifiable:** Yes, in principle: an official catalogue entry on data.gov.in is an authoritative government open-data publication point (when accessible). The dataset content can be independently verified by downloading the published resource from the official catalogue and checking hashes/metadata recorded at retrieval time.

**Notes on this phase’s verification attempt:** `https://www.data.gov.in/catalog/blood-bank-directory-national-health-portal` returned **403** to automated fetch (non-2xx) in this environment; therefore **no file was downloaded and no SHA-256 was computed** from that URL in this step.

---

### Source C — ebloodbank.gov.in — e-BloodBank (NIC)

- **Official organization identity:** National Informatics Centre (NIC), Government of India (as indicated by prior reports/site branding context in repo notes).
- **Exact domain:** `https://ebloodbank.gov.in/` (prior reports reference `https://ebloodbank.gov.in/ebbsso/bloodbanks`).
- **Dataset availability:** Interactive web listing (JavaScript-rendered in prior observations). Prior reports stated coverage limited to specific states (e.g., Andhra Pradesh, Karnataka, Tripura, Jammu & Kashmir in that snapshot) and **West Bengal was not listed**.
- **Publication or update date:** Build/version notes referenced in prior reports (e.g., build info seen previously); not treated as a WB bulk dataset release here.
- **Geographic coverage:** Not West Bengal (per prior reports).
- **Download/API availability:** No bulk download identified; interactive UI.
- **Reuse licence and terms:** Not published as an open downloadable dataset with explicit reuse licence in the reviewed material.
- **Whether automated access is permitted:** No explicit permission stated; interactive/Javascript-rendered access makes bulk extraction impractical and project constraints prohibit scraping.
- **Whether the data is independently verifiable:** Not applicable as a WB source.

**Assessment:** **Not usable for West Bengal.**

---

### Source D — ABDM Health Facility Registry (HFR) / NHPR (NHA)

- **Official organization identity:** National Health Authority (NHA), Ayushman Bharat Digital Mission (ABDM). HFR is part of NHPR/ABDM registries (per ABDM developer docs referenced in web search results).
- **Exact domains/docs referenced:** e.g., `https://docs.abdm.gov.in/`, `https://facility.abdm.gov.in` (portal context), and API docs under `docs.abdm.gov.in` (examples seen in search snippets). Specific endpoint URLs vary by version.
- **Dataset availability (bulk):** **No public bulk open-data download** of the full registry dump described as freely downloadable for this use case. Access is typically via APIs/portals with registration and verification workflows.
- **Publication or update date:** Registry is operational/system of record; not a one-time dated “dataset file” in the same way as data.gov.in catalogue resources.
- **Geographic coverage:** National (facilities registered across India, including WB if registered).
- **Download/API availability:** APIs exist (search/registration flows) but require **authorization/registration** (HPR/HFR workflows, client credentials in some integration paths, verifier processes described in docs). Not a simple anonymous bulk CSV download.
- **Reuse licence and terms:** Terms governed by ABDM/NHA policies and integration agreements; **not published as a GODL-style open bulk dataset** for unrestricted redistribution in this context.
- **Whether automated access is permitted:** Only under ABDM/NHA approved integration/registration and applicable terms; **not permitted as open scraping**.
- **Whether the data is independently verifiable:** Yes for specific facilities via official systems, but **no public bulk snapshot file** for offline third-party bulk verification/audit.

**Assessment:** Requires formal onboarding/authorization; **not a practical, legally straightforward bulk source for one-time WB blood-bank import** without NHA/ABDM onboarding.

---

### Source E — `wbhealth.gov.in` (Official West Bengal Department of Health & Family Welfare website)

- **Official organization identity:** Department of Health & Family Welfare, Government of West Bengal (as shown on `wbhealth.gov.in` pages and official listings). Example page: Blood Service/Blood Disorder section references and the main site (`wbhealth.gov.in`).
- **Exact domain:** `https://www.wbhealth.gov.in/` (e.g., blood bank listing context referenced in prior reports: `https://www.wbhealth.gov.in/Inner/BloodBank` in earlier notes; current page content shows a “Blood Bank List” UI shell in fetched snippet).
- **Dataset availability (bulk):** **No bulk downloadable CSV/Excel dataset** identified on the public pages reviewed; the blood bank list is presented via an interactive UI (district filter) in the fetched snippet (dynamic/loading behaviour implied).
- **Publication or update date:** Not stated as a dated dataset export on the reviewed pages.
- **Geographic coverage:** West Bengal (state-level official site).
- **Download/API availability:** None identified for bulk export.
- **Reuse licence and terms:** Not explicitly published as an open data licence on the reviewed pages; treating as official government web content does not automatically grant redistribution rights beyond normal terms—**no explicit open licence stated**.
- **Whether automated access is permitted:** No explicit permission for automated scraping; interactive UI and project constraints forbid scraping.
- **Whether the data is independently verifiable:** The site is an official state government domain; listings can be treated as an **official reference** for verification against other sources, but **no machine-readable bulk export** is provided.

**Assessment:** **Authoritative reference domain** for WB context, but **not a bulk reusable dataset source** in current form.

---

### Source F — `wbhealthresult.in` (third-party/unclear identity) — **MUST NOT be treated as official**

- **Official organization identity:** **Not independently verified.** Prior reports and this phase’s checks indicate:
  - Domain is **`wbhealthresult.in`** (different from `wbhealth.gov.in`).
  - Web search snippets in this research included results suggesting parked/irrelevant content in some contexts and also cached page text referencing hospital/blood bank style content in others; **no independent evidence confirms it is operated by the Department of Health & Family Welfare, Government of West Bengal.**
  - Any on-page self-claim (if present historically) is **not sufficient** to treat it as an official government source.
- **Exact domain:** `https://www.wbhealthresult.in/` (e.g., `https://www.wbhealthresult.in/pages/blood_bank.html` referenced in prior reports).
- **Dataset availability:** Prior reports extracted a **87-row West Bengal blood-bank candidate list** from that page (static HTML at the time of prior capture) and stored it as `data-import/processed/west-bengal-blood-bank-candidates.csv`.
- **Publication or update date:** **Unknown / not reliably stated** in preserved artifacts.
- **Geographic coverage:** West Bengal (87 entries across districts as previously recorded).
- **Download/API availability:** No official API; prior data was obtained via manual review of that page (static HTML previously).
- **Reuse licence and terms:** **None published / not identifiable** as an open licence. Reuse is **not authorized** by clear terms.
- **Whether automated access is permitted:** Not stated; prior project work treated it as a third-party source to be handled carefully. **Do not scrape.**
- **Whether the data is independently verifiable:** **No.** Not an official government domain with verifiable provenance in this research.
- **Handling in this repo (mandatory):** The existing **87 candidate records must remain `NEEDS_VERIFICATION`**, must **not** be imported as verified, and must **not** be treated as official/government-verified data.

---

### Source G — Other third-party aggregators (informational only)

Examples noted in prior research: Spatial India (paid/compiled), Kaggle mirrors, GitHub repos, AIKosh catalogue pages (may require login/terms). These are **not official government publishers** of the authoritative record for import into this system unless traced back to an official source with clear licence. **Not recommended** for production import without independent verification and licence clearance.

---

## 3) Consolidated comparison (key questions)

| Source | Official org | Domain | Bulk dataset? | Licence/reuse (clear?) | Automated/bulk access allowed? | WB usable now? |
|--------|--------------|--------|---------------|------------------------|--------------------------------|----------------|
| e-RaktKosh | C-DAC / MoHFW | eraktkosh.mohfw.gov.in | No (interactive) | Not clearly open for bulk reuse | No explicit open bulk permission; no scraping | Reference only |
| data.gov.in Blood Bank Directory (NIHFW) | NIHFW / MoHFW | data.gov.in | Yes (catalogue resource, historically CSV/Excel described) | **GODL (NDSAP)** stated in descriptions; **attribution required** | Observed **403** to automated fetch in practice; may require API key/registration for programmatic use; manual browser access depends on site | **Potentially usable IF** an official resource is obtained via permitted means and **recorded with retrieval date + SHA-256** (and attribution/compliance followed) |
| ebloodbank.gov.in (NIC) | NIC | ebloodbank.gov.in | No | Not stated as open bulk dataset | No | No (WB not covered) |
| ABDM HFR/NHPR (NHA) | NHA | docs.abdm.gov.in / facility.abdm.gov.in | No public bulk dump | Integration/policy terms (not GODL bulk dump) | Only via authorized onboarding/APIs | No (not practical bulk import) |
| wbhealth.gov.in | WB DHFW | wbhealth.gov.in | No | No explicit open licence stated | No scraping | Reference only |
| wbhealthresult.in | **Unverified** | wbhealthresult.in | Prior scraped copy exists locally (87 rows) as candidates | **None / unverified** | **No** (do not scrape; treat as untrusted) | **No — must remain NEEDS_VERIFICATION** |

---

## 4) Handling of the existing 87 candidate records (mandatory)

- File: `data-import/processed/west-bengal-blood-bank-candidates.csv` (87 rows).
- **Preserve all 87 records as `NEEDS_VERIFICATION` / unverified.** Do **not** import them into any production import path as verified.
- Do **not** treat `wbhealthresult.in` as an official government website.
- Do **not** scrape restricted/interactive sites to “fill gaps.”
- Any future use of these 87 requires: (a) independent verification against an official source (e.g., wbhealth.gov.in listings cross-check where possible, or e-RaktKosh interactive confirmation by an authorized human process), (b) acquisition of missing fields (address, coordinates, email, licence where applicable) from **official/authoritative** channels, and (c) documented provenance.

---

## 5) If an official downloadable dataset with permitted reuse is found — storage rule (this phase)

**Rule (from task):** If an official downloadable dataset with permitted reuse is found, save an untouched copy in `data-import/original/`, and record **retrieval date** and **SHA-256 checksum**.

**This phase outcome:** No such file was successfully downloaded and stored in `data-import/original/` during this research because:
- `data.gov.in` catalogue page access returned **HTTP 403** to automated fetch in this environment; obtaining the actual resource file would require manual browser access or a registered API key flow not executed here.
- e-RaktKosh provides no bulk export.
- Other sources are not bulk open datasets with clear WB blood-bank reuse rights suitable for this import.

**If a file is later obtained manually (allowed workflow):** place the original file under `data-import/original/` with a clear name (e.g., `blood_bank_directory_nhp_data_gov_in_<retrieved-date>.csv`), record in a report: source URL, publisher, licence (GODL), retrieval date (YYYY-MM-DD), file size, and SHA-256 (e.g., via `Get-FileHash -Algorithm SHA256 <file>`), and **do not modify** the original.

---

## 6) Clear recommendation (which source can safely be used)

### Recommended safest path (pragmatic, legally cautious)

1. **Primary candidate (official, open-licence intent) for bulk directory data:** **data.gov.in — “Blood Bank Directory (National Health Portal)” (NIHFW/MoHFW)**, published under **Government Open Data License – India (GODL/NDSAP)** subject to attribution and GODL terms.  
   **Condition:** Obtain the **official published resource file** (CSV/Excel) via a **permitted method** (manual download from the official catalogue page when accessible, or via an authorised data.gov.in API key flow you control) and **immediately archive the untouched original** in `data-import/original/` with **retrieval date and SHA-256** recorded in a report. **Do not** bypass 403/access controls.

2. **Verification/reference (not bulk import):** Use **e-RaktKosh** and **wbhealth.gov.in** for **human verification** of names/addresses/districts for WB facilities, and to resolve ambiguities — but **do not scrape** them.

3. **Do not use for import:** `wbhealthresult.in` (unverified identity, no clear licence). Do **not** use ebloodbank.gov.in for WB. Do **not** use ABDM HFR as a bulk shortcut without proper onboarding.

### What “safely used” means here

- **Legally/ethically safer bulk source (if obtained properly):** data.gov.in NHP Blood Bank Directory under **GODL**, with full attribution and compliance documented.
- **Operationally safest for WB accuracy today:** combine (a) an official GODL snapshot obtained properly + (b) targeted verification against **wbhealth.gov.in** / **e-RaktKosh** for critical fields (especially addresses/contacts/freshness), because the known snapshot may be **stale** (prior reports noted July 2022 for that dataset lineage).
- **Not safe:** importing the 87 `wbhealthresult.in` rows as verified; scraping interactive portals; using third-party mirrors without licence traceability.

### Immediate next actions (recommended)

1. **Manually** access the data.gov.in catalogue page in a browser, locate the Blood Bank Directory (National Health Portal) resource, download the resource file(s), save an **untouched copy** to `data-import/original/` (e.g., `blood-bank-directory-nhp-<YYYY-MM-DD>.csv`), compute and record **SHA-256** and retrieval date in a follow-up report (Phase 11B input).
2. If download is blocked by login/API key requirements you cannot satisfy, document that blocker and do **not** proceed with import; instead rely on official human verification workflows only.
3. Until an official GODL (or other explicitly permitted) WB-usable bulk file is archived with provenance, **do not create or execute any blood-bank import** from unverified sources. Keep the 87 existing candidates in `NEEDS_VERIFICATION` only.

---

## 7) Summary (one-paragraph)

The only clearly **official, open-licence-oriented** bulk candidate identified in prior research is the **NIHFW/MoHFW Blood Bank Directory on data.gov.in** (Government Open Data License – India / NDSAP) with India-wide coverage (expected to include West Bengal), but automated access was observed as **blocked (403)** and no untouched original file could be archived here; **e-RaktKosh** and **wbhealth.gov.in** are authoritative references but **not bulk-downloadable open datasets** suitable for direct import; **ebloodbank.gov.in** does not cover WB; **ABDM HFR** requires authorization and is not a simple bulk dump. The **87 `wbhealthresult.in`** candidates are **unverified, non-official identity, no clear licence** and must remain **NEEDS_VERIFICATION** with **no import**. **Safest recommended source:** obtain the official **data.gov.in NHP Blood Bank Directory** resource via permitted means, archive it unchanged in `data-import/original/` with **retrieval date and SHA-256**, comply with GODL attribution, then proceed to cleaning/verification (Phase 11B) with WB filtering and cross-checks against **wbhealth.gov.in/e-RaktKosh** as references.

---

## Appendix: quick provenance notes (from repo)

- `data-import/processed/west-bengal-blood-bank-candidates.csv`: 87 rows, all `facility_type=BLOOD_BANK`, `state=West Bengal`, `verification_status=PENDING`, `data_source` referencing `wbhealthresult.in (West Bengal Health Department)` in prior captures — **treat as unverified third-party extract**.
- Prior reports: `phase-10c-*`, `phase-10d-*`, `blood-bank-data-source-research.md`.