# Phase 10E.4 — Hospital Duplicate Candidate Review

**Status:** COMPLETED — read-only investigation  
**Project progress:** Phase 10E.4 COMPLETED; Phase 10E.3 COMPLETED; Phase 10E.5 NOT STARTED  
**Date:** 11-12-2026  
**Scope:** All 10 duplicate candidates reported by Phase 10E.3  
**Database changes:** None  
**Source changes:** None  
**Phase 10E.5 / actual import:** Not started  

## 1. Executive summary

Phase 10E.3 found 1,158 cleaned West Bengal hospital records, 1,148 eligible records, **1 EXACT** duplicate, **9 POSSIBLE** duplicates, 0 invalid records, and 0 existing-source matches on the confirmed empty target. The dry-run left `bb_facility_directory` at 0 rows before and after. The original Phase 10E.3 report remains marked **COMPLETED**.

Reproducing the importer’s checks read-only against the same 1,158-row cleaned CSV on an empty duplicate baseline produced exactly **10 candidates**:

| Recommendation | Count |
|---|---:|
| `CONFIRMED_DUPLICATE` | 1 |
| `LIKELY_DUPLICATE` | 1 |
| `DISTINCT_FACILITIES` | 6 |
| `NEEDS_MANUAL_VERIFICATION` | 2 |
| **Total** | **10** |

Importer-level category totals remain **1 EXACT + 9 POSSIBLE = 10**. Recommendations are a careful in-source review, not permission to merge, delete, skip silently, add, or approve anything. No candidate is automatically removed in this phase. Conflicting fields must not be silently resolved.

### Practical import-planning note

The current importer would leave all 10 records skipped in the Phase 10E.3 empty-database dry-run; on that unchanged baseline its report is **1,148 eligible / 1 exact / 9 possible / 0 invalid / 1,158 total**. The `CONFIRMED_DUPLICATE` finding supports keeping the exact duplicate skipped. `LIKELY_DUPLICATE`, `DISTINCT_FACILITIES`, and `NEEDS_MANUAL_VERIFICATION` are evidence classifications only. Importing distinct facilities, recovering a likely duplicate’s fuller metadata, choosing which contradictory value to retain, or investigating unresolved records would require separate approval and possibly separately approved importer/source changes. No such change is made here.

## 2. Review methodology

1. Read Phase 10E.3, Phase 10E.1, Phase 10E.2, Phase 10D, and Phase 10D.1 reports.
2. Inspected `HospitalDirectoryImportService`, `FacilityDirectoryImportController`, `FacilityDirectoryRepository`, `FacilityDirectory`, and the generated cleaned CSV.
3. Read original source `data-import/original/hospital_directory.csv`, cleaned source `data-import/processed/west-bengal-hospitals-cleaned.csv`, six-row `data-import/rejected/west-bengal-hospitals-review.csv`, and 87-row `data-import/processed/west-bengal-blood-bank-candidates.csv`.
4. Reconstructed importer order exactly:
   - reject invalid rows;
   - check `HOSPITAL_DIRECTORY_CSV` + `source_record_id`;
   - check case-insensitive **name + address + state** (`EXACT`);
   - check case-insensitive **name + district + state** (`POSSIBLE`);
   - otherwise mark eligible on an empty target.
5. Required hospital fields are `name`, `address`, `district`, `state`, and `source_record_id`; `facility_type` must be `HOSPITAL`; `data_source` must be `HOSPITAL_DIRECTORY_CSV`. `contact_phone` may be null.
6. Compared both source records’ relevant original fields with their cleaned fields. Original name/address/district/state/source-ID values are preserved. Original `Telephone` maps to cleaned `contact_phone`; original `Hospital_Primary_Email_Id` maps to cleaned `contact_email`; source `0` or blank placeholders are not turned into invented content. Original `Location_Coordinates`, if present, is not evidence invented into cleaned coordinates; in these candidates original `Location_Coordinates` is blank and cleaned `latitude`, `longitude`, `city`, `contact_email`, or other fields are not invented. `city` remains blank in cleaned records.
7. Compared **all cleaned CSV columns** for field-level matches/differences. `source_record_id` differs in every pair because these are distinct source rows. Blank and `0` placeholders are not silently equated in this field-level diff.
8. Checked full `name + district + state` groups. One group, **Vasan Eye Care Hospital | Kolkata | West Bengal**, has **three** source records; its two later records are Candidates 5 and 10 against the same first record. The other listed groups have two records.
9. Used only evidence in the original and cleaned files. No external web verification, geocoding, address enrichment, spelling correction, merging, or assumption of chain/branch status. `DISTINCT_FACILITIES` means no in-source duplicate evidence / conflicting location evidence; it is not an external verification claim. `NEEDS_MANUAL_VERIFICATION` marks insufficient in-source proof.
10. Kept all six hospital records with missing address in `west-bengal-hospitals-review.csv` excluded. Kept all 87 unverified blood-bank candidates excluded; no `BLOOD_BANK` record is in the hospital cleaned CSV. No `wbhealthresult.in` source was treated as officially verified.

### Row-number convention

- `source_record_id`: original `Sr_No`, copied to cleaned `source_record_id`.
- `original_csv_record_number` / original CSV row number: 1-based data-record number in original `hospital_directory.csv`, excluding the header; original `Sr_No` is separately retained. The candidate CSV uses `primary_original_csv_row_number` and `duplicate_original_csv_row_number`.
- `cleaned_csv_row_number`: 1-based data-record number in `west-bengal-hospitals-cleaned.csv`, excluding the header. The candidate CSV uses `primary_cleaned_csv_row_number` and `duplicate_cleaned_csv_row_number`.
- Original `Location`, `Pincode`, `Telephone`, `Hospital_Primary_Email_Id`, `Location_Coordinates`, `Hospital_Category`, `Hospital_Care_Type`, `Discipline_Systems_of_Medicine`, `Website`, and source `0` placeholders are quoted only as found in source; nothing is repaired.

### Recommendation definitions

- `CONFIRMED_DUPLICATE`: importer-level exact in-source duplicate is confirmed; other conflicting metadata does not change the fact that name + address + state match. No retention/merge decision is made.
- `LIKELY_DUPLICATE`: strong in-source evidence of same facility/listing, but not exact importer equality; manual choice of fuller record and contradictions is needed.
- `DISTINCT_FACILITIES`: conflicting address/location/pincode/phone or other evidence; shared name and district are insufficient to establish duplication. Separate branches cannot always be distinguished from separate facilities without external verification.
- `NEEDS_MANUAL_VERIFICATION`: in-source evidence is insufficient to choose among duplicate, separate branch/facility, spelling error, or other explanation.

## 3. Candidate investigations

### Candidate 1 — Katwa Nursing Home — `POSSIBLE` — `NEEDS_MANUAL_VERIFICATION`

**Manual review required:** YES  
**Recommendation evidence:** Same name + district + state; conflicting address; no decisive phone/coordinate evidence.

- **District / state:** Bardhaman / West Bengal
- **Source record IDs:** `31020`, `31021`
- **Original rows:** `31020` original CSV record 29245; `31021` original CSV record 29246
- **Cleaned rows:** 136, 137
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_phone`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `pincode`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `source_record_id`
- **Extra shared evidence:** both pincodes are `713130`; both original `Telephone`, `Mobile_Number`, `Emergency_Num`, `Hospital_Primary_Email_Id`, `Location_Coordinates`, and cleaned contact fields are blank/`0` placeholders; no coordinates.

#### A — source `31020`

- **Hospital name:** Katwa Nursing Home
- **Full address:** Station Bazar , Katwa
- **Original name / address / district / state:** Katwa Nursing Home / Station Bazar , Katwa / Bardhaman / West Bengal
- **Cleaned name / address / district / state:** Katwa Nursing Home / Station Bazar , Katwa / Bardhaman / West Bengal
- **Original `Location`:** Station Bazar, Katwa Burdwan
- **Original pincode:** `713130`; cleaned pincode `713130`
- **Original `Telephone` → cleaned `contact_phone`:** blank/`0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned `latitude` / `longitude`:** blank → blank / blank
- **Cleaned `city`:** blank

#### B — source `31021`

- **Hospital name:** Katwa Nursing Home
- **Full address:** Katoyastation Bazar, Kachari Road, Near Juma Masjid
- **Original name / address / district / state:** Katwa Nursing Home / Katoyastation Bazar, Kachari Road, Near Juma Masjid / Bardhaman / West Bengal
- **Cleaned name / address / district / state:** Katwa Nursing Home / Katoyastation Bazar, Kachari Road, Near Juma Masjid / Bardhaman / West Bengal
- **Original `Location`:** Katoyastation Bazar, Kachari Road, Near Juma Masjid
- **Original pincode:** `713130`; cleaned pincode `713130`
- **Original `Telephone` → cleaned `contact_phone`:** `0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned `latitude` / `longitude`:** blank → blank / blank
- **Cleaned `city`:** blank

**Evidence / reasoning:** The shared name and locality plus shared pincode make review necessary, but `Station Bazar` vs `Katoyastation Bazar, Kachari Road, Near Juma Masjid` are materially different address strings. Shared pincode can cover multiple premises; it cannot prove same premises. Without phone, coordinate, or other corroboration, cannot choose duplicate vs separate address/branch vs source address error. Nothing is corrected.

### Candidate 2 — Dreamland Nursing Home — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; external chain/branch check would need separate authorization  
**Recommendation evidence:** Conflicting address, pincode, original `Location`; no phone/coordinate rescue.

- **District / state:** Bardhaman / West Bengal
- **Source record IDs:** `31014`, `31025`
- **Original rows:** `31014` original CSV record 29239; `31025` original CSV record 29250
- **Cleaned rows:** 130, 141
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_phone`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `source_record_id`, `pincode`
- **Differing `pincode`:** `713103` vs `713201`

#### A — source `31014`

- **Hospital name:** Dreamland Nursing Home
- **Full address:** Indraprastha, Baburbagh;OppositeCity Hotel Rajbati
- **District / state:** Bardhaman / West Bengal
- **Original name / address:** Dreamland Nursing Home / Indraprastha, Baburbagh;OppositeCity Hotel Rajbati
- **Cleaned name / address:** Dreamland Nursing Home / Indraprastha, Baburbagh;OppositeCity Hotel Rajbati
- **Original `Location`:** Indraprastha, Baburbagh;OppositeCity Hotel Rajbati
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31025`

- **Hospital name:** Dreamland Nursing Home
- **Full address:** Sanjib Sarani , Station Bazar
- **District / state:** Bardhaman / West Bengal
- **Original name / address:** Dreamland Nursing Home / Sanjib Sarani , Station Bazar
- **Cleaned name / address:** Dreamland Nursing Home / Sanjib Sarani , Station Bazar
- **Original `Location`:** Sanjib Sarani, Station Bazar
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Both address, pincode, and original `Location` point to different localities/streets. Shared name + Bardhaman + West Bengal is insufficient. The in-source conflicts support not treating them as exact/likely duplicate; `DISTINCT_FACILITIES` remains a triage classification, not an externally verified assertion. A shared chain or one listing containing another location cannot be ruled out from these files.

### Candidate 3 — Eve Land Nursing Home — `POSSIBLE` — `NEEDS_MANUAL_VERIFICATION`

**Manual review required:** YES  
**Recommendation evidence:** Shared name + Kalna + Bardhaman; address spelling/locality differences; pincode conflict; no phone/coordinates.

- **District / state:** Bardhaman / West Bengal
- **Source record IDs:** `30986`, `31088`
- **Original rows:** `30986` original CSV record 29211; `31088` original CSV record 29313
- **Cleaned rows:** 102, 203
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_phone`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `source_record_id`, `pincode`
- **Differing `pincode`:** `713101` vs `713409`

#### A — source `30986`

- **Hospital name:** Eve Land Nursing Home
- **Full address:** Madhuban(Baidyapur More),Kalna
- **District / state:** Bardhaman / West Bengal
- **Original name / address:** Eve Land Nursing Home / Madhuban(Baidyapur More),Kalna
- **Cleaned name / address:** Eve Land Nursing Home / Madhuban(Baidyapur More),Kalna
- **Original `Location`:** Madhuban(Baidyapur More),Kalna,Burdwan
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31088`

- **Hospital name:** Eve Land Nursing Home
- **Full address:** Baidyapur Nore, Kalna
- **District / state:** Bardhaman / West Bengal
- **Original name / address:** Eve Land Nursing Home / Baidyapur Nore, Kalna
- **Cleaned name / address:** Eve Land Nursing Home / Baidyapur Nore, Kalna
- **Original `Location`:** Baidyapur Nore, Kalna
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** `Madhuban(Baidyapur More)` vs `Baidyapur Nore`, shared `Kalna`, `More` vs `Nore`, and `Kalna` vs `Kalna,Burdwan` in original `Location` are suggestive but not proof. Pincodes differ and no phone/email/coordinates corroborate. The source also has an `Eve Land Nursing Home` name repeat but not enough to establish whether addresses are alternate listings, separate branch, separate facility, or spelling errors. We do not “correct” `Nore` to `More`.

### Candidate 4 — Speed Age Hospital — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; separate branch verification would need external evidence  
**Recommendation evidence:** Two conflicting Kolkata addresses/pincodes; only second has phone.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31588`, `31602`
- **Original rows:** `31588` original CSV record 29813; `31602` original CSV record 29827
- **Cleaned rows:** 701, 715
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `contact_phone`, `source_record_id`, `pincode`
- **Differing `pincode`:** `700073` vs `700089`

#### A — source `31588`

- **Hospital name:** Speed Age Hospital
- **Full address:** 476 Sahid Hemanta Basu Sarani, Chittaranjan\nAvenue
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Speed Age Hospital / 476 Sahid Hemanta Basu Sarani, Chittaranjan\nAvenue
- **Cleaned name / address:** Speed Age Hospital / 476 Sahid Hemanta Basu Sarani, Chittaranjan\nAvenue
- **Original `Location`:** 476 Sahid Hemanta Basu Sarani, Chittaranjan\nAvenue
- **Original `Telephone` → cleaned `contact_phone`:** `0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31602`

- **Hospital name:** Speed Age Hospital
- **Full address:** 848 E Block-A Lake Town
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Speed Age Hospital / 848 E Block-A Lake Town
- **Cleaned name / address:** Speed Age Hospital / 848 E Block-A Lake Town
- **Original `Location`:** 848 E Block-A Lake Town Kolkata
- **Original `Telephone` → cleaned `contact_phone`:** `033    25343170, 25343170,` → `033    25343170, 25343170,`
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Chittaranjan Avenue and Lake Town, `700073` and `700089`, and the address strings are distinct. Presence of phone on only one record does not bridge conflicting locations. Consistent with separate branches or separate facilities sharing a name; not shown duplicate. Literal `\n` in source address is preserved. Original `Location_Coordinates` is blank for both records; no coordinates are invented.

### Candidate 5 — Vasan Eye Care Hospital — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; branch verification would need external evidence  
**Recommendation evidence:** Three records share name + Kolkata + state; this pair has disjoint address/pincode and phone only on second.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31480`, `31615`
- **Original rows:** `31480` original CSV record 29705; `31615` original CSV record 29840
- **Cleaned rows:** 593, 728
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `contact_phone`, `source_record_id`, `pincode`
- **Differing `pincode`:** `700026` vs `700107`
- **Full group also includes:** source `31897`, original CSV record 30122, cleaned row 1007, full address `Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake`, pincode `700064`, contact phone `03  39890000`; this is Candidate 10 against the same first record. No fourth record exists in this source group.

#### A — source `31480`

- **Hospital name:** Vasan Eye Care Hospital
- **Full address:** 15A Nepal Bhattacharjee Street
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Vasan Eye Care Hospital / 15A Nepal Bhattacharjee Street
- **Cleaned name / address:** Vasan Eye Care Hospital / 15A Nepal Bhattacharjee Street
- **Original `Location`:** 15A Nepal Bhattacharjee Street,
- **Original `Telephone` → cleaned `contact_phone`:** `0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31615`

- **Hospital name:** Vasan Eye Care Hospital
- **Full address:** Reni Towers 1842, Rajdanga Main Road, ,Near Geethanjali Stadium
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Vasan Eye Care Hospital / Reni Towers 1842, Rajdanga Main Road, ,Near Geethanjali Stadium
- **Cleaned name / address:** Vasan Eye Care Hospital / Reni Towers 1842, Rajdanga Main Road, ,Near Geethanjali Stadium
- **Original `Location`:** Reni Towers 1842, Rajdanga Main Road,Near Geethanjali Stadium
- **Original `Telephone` → cleaned `contact_phone`:** `033  39890700` → `033  39890700`
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Nepal Bhattacharjee Street / `700026`, Rajdanga / `700107`, and other group member Andromeda Salt Lake / `700064` are disjoint. This pair’s phone and address conflicts do not indicate duplication. Consistent with separate branches or separate facilities; not merged. The source has an apparent blank in `Rajdanga Main Road, ,Near`; it is preserved.

### Candidate 6 — Belle Vue Clinic — `POSSIBLE` — `LIKELY_DUPLICATE`

**Manual review required:** YES  
**Recommendation evidence:** Same number + street + pincode; punctuation difference; explicit `Formerly Loudon Street`; second has fuller contact data; address not exactly equal.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31400`, `31624`
- **Original rows:** `31400` original CSV record 29625; `31624` original CSV record 29849
- **Cleaned rows:** 513, 737
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `subdistrict`, `pincode`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `contact_phone`, `contact_email`, `source_record_id`, `hospital_category`, `hospital_care_type`, `discipline`
- **Shared `pincode`:** `700017`

#### A — source `31400`

- **Hospital name:** Belle Vue Clinic
- **Full address:** 9, Dr U N Brahmachari Street
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Belle Vue Clinic / 9, Dr U N Brahmachari Street
- **Cleaned name / address:** Belle Vue Clinic / 9, Dr U N Brahmachari Street
- **Original `Location`:** 9, Dr U N Brahmachari Street Kolkata Kolkata
- **Original `Telephone` → cleaned `contact_phone`:** `033    22872321` → `033    22872321`
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank
- **Cleaned `hospital_category` / `hospital_care_type` / `discipline`:** blank / blank / blank; original `0` placeholders are not promoted; these cleaned fields, if present, are not imported into `FacilityDirectory`

#### B — source `31624`

- **Hospital name:** Belle Vue Clinic
- **Full address:** 9, Dr.U.N.Brahmachari Street\n(Formerly Loudon Street)
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Belle Vue Clinic / 9, Dr.U.N.Brahmachari Street\n(Formerly Loudon Street)
- **Cleaned name / address:** Belle Vue Clinic / 9, Dr.U.N.Brahmachari Street\n(Formerly Loudon Street)
- **Original `Location`:** 9, Dr.U.N.Brahmachari Street\n(Formerly Loudon Street),
- **Original `Telephone` → cleaned `contact_phone`:** `033 22872321, 033 22872322, 033 22876925, 033 22877473` → same
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `info@bellevueclinic.com` → `info@bellevueclinic.com`
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank
- **Original `Website`:** `www.bellevueclinic.com` (not imported); original `Hospital_Category` `Private`; original `Hospital_Care_Type` `Hospital`; original `Discipline_Systems_of_Medicine` `Allopathic`
- **Cleaned `hospital_category` / `hospital_care_type` / `discipline`:** `Private` / `Hospital` / `Allopathic`; source-derived fields are present in cleaned CSV but not imported into `FacilityDirectory`

**Evidence / reasoning:** Number `9`, `Dr` + initials `U N` / `U.N.`, `Brahmachari Street`, `700017`, name, district, and state align. Difference is punctuation; B explicitly says former name `Loudon Street`. B’s phone list contains A’s `033 22872321` (spacing differs) plus `033 22872322`, `033 22876925`, `033 22877473`; B has contact email + website while A has blank placeholders; B has fuller clinic/care/discipline data. Strong `LIKELY_DUPLICATE`. Because full address is not exactly equal under importer rule, not `CONFIRMED_DUPLICATE`. No field is merged and no retention choice is made.

### Candidate 7 — AMRI Hospitals, Saltlake Annexe — `EXACT` — `CONFIRMED_DUPLICATE`

**Manual review required:** NO for duplicate finding; contradictory metadata retention would need separate review before any merge  
**Recommendation evidence:** Exact case-insensitive name + full address + state; separate source IDs; conflicts in pincode/phone/website; shared phone + email.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31619`, `31635`
- **Original rows:** `31619` original CSV record 29844; `31635` original CSV record 29860
- **Cleaned rows:** 732, 748
- **Matching duplicate-rule fields:** `name`, `address`, `state`
- **Matching fields:** `facility_type`, `name`, `address`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `contact_phone`, `source_record_id`, `pincode`
- **Differing `pincode`:** `700098` vs `700091`

#### A — source `31619`

- **Hospital name:** AMRI Hospitals, Saltlake Annexe
- **Full address:** KB 24, Saltlake City
- **District / state:** Kolkata / West Bengal
- **Original name / address:** AMRI Hospitals, Saltlake Annexe / KB 24, Saltlake City
- **Cleaned name / address:** AMRI Hospitals, Saltlake Annexe / KB 24, Saltlake City
- **Original `Location`:** KB 24, Saltlake City
- **Original `Telephone` → cleaned `contact_phone`:** `033 66147700, 033 66148596, 033 66148597, 033 66149597\n` → same including trailing `\n` sequence
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `amri@amrihospitals.in` → `amri@amrihospitals.in`
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank
- **Original `Website`:** `http://www.amrihospitals.in/saltlake/departments/saltlake_annexe_departments.php` (not imported); original `Emergency_Num` is `0` for A

#### B — source `31635`

- **Hospital name:** AMRI Hospitals, Saltlake Annexe
- **Full address:** KB 24, Saltlake City
- **District / state:** Kolkata / West Bengal
- **Original name / address:** AMRI Hospitals, Saltlake Annexe / KB 24, Saltlake City
- **Cleaned name / address:** AMRI Hospitals, Saltlake Annexe / KB 24, Saltlake City
- **Original `Location`:** KB 24, Saltlake City
- **Original `Telephone` → cleaned `contact_phone`:** `033 66147700, 033 66148596` → same
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `amri@amrihospitals.in` → `amri@amrihospitals.in`
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank
- **Original `Website`:** `www.amrihospital.com` (not imported); original `Emergency_Num` `033 6450000` is separate from `Telephone` and does not automatically map to `contact_phone`

**Evidence / reasoning:** Name, full address, district, state match. The importer’s Check 2 would reject/skip B as `EXACT_DUPLICATE`. A has a superset phone list containing B’s two numbers; B’s cleaned phone list contains only B’s original `Telephone`, not original `Emergency_Num`. A has two extra phone numbers; pincodes `700098` vs `700091`, websites `amrihospitals.in` vs `amrihospital.com`, and details conflict. Those contradictions affect which source record/fields would be retained in a separately approved merge; they do not negate the confirmed in-source duplicate listing. No record is deleted or merged. B also has original `Emergency_Num` `033 6450000`, but the cleaned/importer `contact_phone` uses original `Telephone`, not `Emergency_Num`.

### Candidate 8 — Central Nursing Home — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; branch/chain check would need external evidence  
**Recommendation evidence:** Same name + Nadia + state; Krishnanagar vs Ranaghat; different roads, pincodes, phone.

- **District / state:** Nadia / West Bengal
- **Source record IDs:** `31818`, `31837`
- **Original rows:** `31818` original CSV record 30043; `31837` original CSV record 30062
- **Cleaned rows:** 928, 947
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `contact_phone`, `source_record_id`, `pincode`
- **Differing `pincode`:** `741101` vs `741201`

#### A — source `31818`

- **Hospital name:** Central Nursing Home
- **Full address:** 26 B L Chatterjee Road , Krishnanagar
- **District / state:** Nadia / West Bengal
- **Original name / address:** Central Nursing Home / 26 B L Chatterjee Road , Krishnanagar
- **Cleaned name / address:** Central Nursing Home / 26 B L Chatterjee Road , Krishnanagar
- **Original `Location`:** 26 B L Chatterjee Road, Krishnanagar
- **Original `Telephone` → cleaned `contact_phone`:** `0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31837`

- **Hospital name:** Central Nursing Home
- **Full address:** 85/1, Ravindra Sarani, Ranaghat
- **District / state:** Nadia / West Bengal
- **Original name / address:** Central Nursing Home / 85/1, Ravindra Sarani, Ranaghat
- **Cleaned name / address:** Central Nursing Home / 85/1, Ravindra Sarani, Ranaghat
- **Original `Location`:** 85/1, Ravindra Sarani, Ranaghat, Nadia
- **Original `Telephone` → cleaned `contact_phone`:** `03473    215249` → `03473    215249`
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Krishnanagar vs Ranaghat, road vs Sarani address, `741101` vs `741201`, and phone only on Ranaghat record are conflicting. Shared name + Nadia does not establish duplication. Consistent with separate facilities; separate branches or a listing error are not excluded without external evidence.

### Candidate 9 — The Apollo Clinic — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; branch verification would need external evidence  
**Recommendation evidence:** Disjoint Kolkata addresses/pincodes; no phone; conflicting location.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31424`, `31896`
- **Original rows:** `31424` original CSV record 29649; `31896` original CSV record 30121
- **Cleaned rows:** 537, 1006
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_phone`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `source_record_id`, `pincode`
- **Differing `pincode`:** `700017` vs `700064`

#### A — source `31424`

- **Hospital name:** The Apollo Clinic
- **Full address:** 39, Shakespeare Sarani, Theatre Road
- **District / state:** Kolkata / West Bengal
- **Original name / address:** The Apollo Clinic / 39, Shakespeare Sarani, Theatre Road
- **Cleaned name / address:** The Apollo Clinic / 39, Shakespeare Sarani, Theatre Road
- **Original `Location`:** 39, Shakespeare Sarani, Theatre Road, Kolkata
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31896`

- **Hospital name:** The Apollo Clinic
- **Full address:** Block Dc, 1St Floor, City Centre, Salt Lake City
- **District / state:** Kolkata / West Bengal
- **Original name / address:** The Apollo Clinic / Block Dc, 1St Floor, City Centre, Salt Lake City
- **Cleaned name / address:** The Apollo Clinic / Block Dc, 1St Floor, City Centre, Salt Lake City
- **Original `Location`:** Block Dc, 1St Floor, City Centre, Salt Lake City
- **Original `Telephone` / `Mobile_Number` / `Emergency_Num`:** `0` / `0` / `0`
- **Cleaned `contact_phone`:** blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Shakespeare Sarani / Theatre Road / `700017` vs City Centre / Salt Lake / `700064`; no phone; disjoint addresses. Shared name + Kolkata only is insufficient. Consistent with separate branches/facilities. `Block Dc`, `1St`, and other source spelling irregularities are preserved, not repaired.

### Candidate 10 — Vasan Eye Care Hospital — `POSSIBLE` — `DISTINCT_FACILITIES`

**Manual review required:** NO for current in-source triage; branch verification would need external evidence  
**Recommendation evidence:** Same three-record group; Nepal Bhattacharjee vs Andromeda Salt Lake; `700026` vs `700064`; phone only on second.

- **District / state:** Kolkata / West Bengal
- **Source record IDs:** `31480`, `31897`
- **Original rows:** `31480` original CSV record 29705; `31897` original CSV record 30122
- **Cleaned rows:** 593, 1007
- **Matching duplicate-rule fields:** `name`, `district`, `state`
- **Matching fields:** `facility_type`, `name`, `city`, `district`, `state`, `latitude`, `longitude`, `contact_email`, `data_source`, `verification_status`, `registration_number`, `beds`, `establishment_year`, `ownership_type`, `hospital_category`, `hospital_care_type`, `discipline`, `subdistrict`, `town`, `suburb`, `village`
- **Differing fields:** `address`, `contact_phone`, `source_record_id`, `pincode`
- **Differing `pincode`:** `700026` vs `700064`

#### A — source `31480`

- **Hospital name:** Vasan Eye Care Hospital
- **Full address:** 15A Nepal Bhattacharjee Street
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Vasan Eye Care Hospital / 15A Nepal Bhattacharjee Street
- **Cleaned name / address:** Vasan Eye Care Hospital / 15A Nepal Bhattacharjee Street
- **Original `Location`:** 15A Nepal Bhattacharjee Street,
- **Original `Telephone` → cleaned `contact_phone`:** `0` → blank
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

#### B — source `31897`

- **Hospital name:** Vasan Eye Care Hospital
- **Full address:** Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake
- **District / state:** Kolkata / West Bengal
- **Original name / address:** Vasan Eye Care Hospital / Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake
- **Cleaned name / address:** Vasan Eye Care Hospital / Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake
- **Original `Location`:** Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake, Kolkata
- **Original `Telephone` → cleaned `contact_phone`:** `03  39890000` → `03  39890000`
- **Original `Hospital_Primary_Email_Id` → cleaned `contact_email`:** `0` → blank
- **Original `Location_Coordinates` → cleaned coordinates:** blank → blank / blank

**Evidence / reasoning:** Nepal Bhattacharjee Street vs Andromeda Salt Lake; `700026` vs `700064`; phone `03  39890000` only on second. First record in this pair has no phone. The third group record at Rajdanga has `033  39890700`; shared hospital name does not bridge disjoint addresses. Consistent with separate branches/facilities; not duplicate. No spelling irregularities (`Dd`, `1St`, `Saltlake`, `Salt Lake`, `Kolkata`) are silently changed.

## 4. Candidate-by-candidate comparison table

The machine-readable output contains all fields and one row per candidate. Summary:

| # | Cat. | Source IDs | Hospital name | Full address A / B | District / state | Matching duplicate fields | Differing fields | Recommendation |
|---:|---|---|---|---|---|---|---|---|
| 1 | POSSIBLE | 31020 / 31021 | Katwa Nursing Home | Station Bazar , Katwa / Katoyastation Bazar, Kachari Road, Near Juma Masjid | Bardhaman / West Bengal | name, district, state | address, source_record_id | NEEDS_MANUAL_VERIFICATION |
| 2 | POSSIBLE | 31014 / 31025 | Dreamland Nursing Home | Indraprastha, Baburbagh;OppositeCity Hotel Rajbati / Sanjib Sarani , Station Bazar | Bardhaman / West Bengal | name, district, state | address, source_record_id, pincode | DISTINCT_FACILITIES |
| 3 | POSSIBLE | 30986 / 31088 | Eve Land Nursing Home | Madhuban(Baidyapur More),Kalna / Baidyapur Nore, Kalna | Bardhaman / West Bengal | name, district, state | address, source_record_id, pincode | NEEDS_MANUAL_VERIFICATION |
| 4 | POSSIBLE | 31588 / 31602 | Speed Age Hospital | 476 Sahid Hemanta Basu Sarani, Chittaranjan\nAvenue / 848 E Block-A Lake Town | Kolkata / West Bengal | name, district, state | address, contact_phone, source_record_id, pincode | DISTINCT_FACILITIES |
| 5 | POSSIBLE | 31480 / 31615 | Vasan Eye Care Hospital | 15A Nepal Bhattacharjee Street / Reni Towers 1842, Rajdanga Main Road, ,Near Geethanjali Stadium | Kolkata / West Bengal | name, district, state | address, contact_phone, source_record_id, pincode | DISTINCT_FACILITIES |
| 6 | POSSIBLE | 31400 / 31624 | Belle Vue Clinic | 9, Dr U N Brahmachari Street / 9, Dr.U.N.Brahmachari Street\n(Formerly Loudon Street) | Kolkata / West Bengal | name, district, state | address, contact_phone, contact_email, source_record_id, hospital_category, hospital_care_type, discipline | LIKELY_DUPLICATE |
| 7 | EXACT | 31619 / 31635 | AMRI Hospitals, Saltlake Annexe | KB 24, Saltlake City / KB 24, Saltlake City | Kolkata / West Bengal | name, address, state | contact_phone, source_record_id, pincode | CONFIRMED_DUPLICATE |
| 8 | POSSIBLE | 31818 / 31837 | Central Nursing Home | 26 B L Chatterjee Road , Krishnanagar / 85/1, Ravindra Sarani, Ranaghat | Nadia / West Bengal | name, district, state | address, contact_phone, source_record_id, pincode | DISTINCT_FACILITIES |
| 9 | POSSIBLE | 31424 / 31896 | The Apollo Clinic | 39, Shakespeare Sarani, Theatre Road / Block Dc, 1St Floor, City Centre, Salt Lake City | Kolkata / West Bengal | name, district, state | address, source_record_id, pincode | DISTINCT_FACILITIES |
| 10 | POSSIBLE | 31480 / 31897 | Vasan Eye Care Hospital | 15A Nepal Bhattacharjee Street / Andromeda, Dd-30, Sector-1, Saltlake City, Salt Lake | Kolkata / West Bengal | name, district, state | address, contact_phone, source_record_id, pincode | DISTINCT_FACILITIES |

The full `matching_fields` and `differing_fields` lists (not just duplicate-rule fields) are in `phase-10e-4-duplicate-candidates.csv`. Matching fields in each pair shown here are the duplicate-check fields, not a claim that no other fields match.

## 5. Final recommendation for import planning

1. Do **not** delete or merge anything in this phase.
2. Candidate 7 is a confirmed duplicate within the source; keep its second importer occurrence skipped. Before any separately approved merge, resolve contradictory pincode/phone/website metadata without choosing a value silently.
3. Candidate 6 is likely the same clinic listed twice; a human should choose whether to retain the fuller second source record, which address/punctuation form to use, and how to reconcile phone/contact fields. The current importer would not merge metadata.
4. Candidates 2, 4, 5, 8, 9, 10 have in-source conflicting locations consistent with distinct facilities or branches; shared name alone is insufficient. Do not “fix” addresses. Any recovery would require separate verification and approval.
5. Candidates 1 and 3 remain `NEEDS_MANUAL_VERIFICATION`; obtain reliable evidence before classifying duplicate vs separate address/branch/facility or correcting source. Any `NEEDS_MANUAL_VERIFICATION` blocks automatic import progression under Phase 10E.5.
6. All records, if ever imported separately, remain `PENDING`; no approvals, no fake accounts, no coordinates, no invented city/email/address. No blood-bank candidate is included. Six manual-review hospital records are excluded. Original cleaned source must not be changed in this phase.
7. Since no importer logic is changed, recommendations cannot by themselves reclassify records inside the current dry-run. A final dry-run after this review would still need to match importer output; any desired handling of `DISTINCT_FACILITIES`, `LIKELY_DUPLICATE`, or `NEEDS_MANUAL_VERIFICATION` requires separate explicit approval and would not be implemented here.

## 6. Limitations and unresolved questions

- No unsupported external verification was used. The original `Location`, pincode, phone, email, website, and address text are evidence, not proof of current real-world facility identity.
- No coordinates exist for these candidates in `Location_Coordinates`; none were invented. City remains blank in cleaned data; original `Town` is not silently promoted.
- `0`, empty strings, blank phone, blank email, blank web, and literal `\n` sequences are preserved as found; source `0` placeholders are not repaired. The cleaned pipeline maps source `0`/blank `Telephone` or `Hospital_Primary_Email_Id` to blank; any observed cleaned `0` discrepancies are not corrected here.
- `CONFIRMED_DUPLICATE` confirms a duplicate listing in supplied source, not which contradictory value is true.
- `DISTINCT_FACILITIES` does not necessarily prove two legal entities; separate branches/chains or source address errors remain possible where stated.
- `LIKELY_DUPLICATE` is not exact importer equality.
- Unresolved Candidate 1 and Candidate 3 need manual verification. Candidate 6 needs retention/contradiction choice. Candidate 7 needs contradiction choice only if merging. Others classified distinct still require human review of this report before any import-planning change.
- No external source is treated as officially verifying `wbhealthresult.in`; no unverified blood banks are considered.

## 7. Final verification

| Check | Result |
|---|---|
| Exactly 10 duplicate candidates investigated | PASS |
| 1 EXACT + 9 POSSIBLE reconciles with Phase 10E.3 | PASS |
| All 10 documented matching fields, differing fields, evidence, recommendation, reason | PASS |
| Original and cleaned relevant values compared | PASS |
| Original CSV record number / source ID retained | PASS |
| Cleaned CSV row number retained | PASS |
| Full `Vasan Eye Care Hospital` three-record group checked | PASS |
| Source files unchanged by Phase 10E.4 | PASS — only the two Phase 10E.4 reports were written |
| Original 1,158 cleaned records remain present | PASS; no write commands targeted sources; 1,164 West Bengal = 1,158 cleaned + 6 review reconciliation in existing reports |
| Six manual-review hospital records excluded | PASS |
| 87 unverified blood-bank candidates excluded | PASS |
| No application code changed by Phase 10E.4 | PASS; unrelated pre-existing working-tree changes were neither made nor reverted |
| No schema or database records changed by Phase 10E.4 | PASS |
| No database connection required for Phase 10E.4 | PASS |
| Phase 10E.3 remains COMPLETED | PASS |
| Phase 10E.4 outputs generated | PASS |
| Phase 10E.4 marked COMPLETED | PASS |
| Stop without starting Phase 10E.5 | PASS |

**Outputs**

- `data-import/reports/phase-10e-4-duplicate-review-report.md`
- `data-import/reports/phase-10e-4-duplicate-candidates.csv`

**STOP.** Await explicit human review of both reports and separate approval before any import-related changes. Do not execute actual import.
