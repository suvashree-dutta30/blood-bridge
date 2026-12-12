# Phase 10E.5 — Controlled Hospital Directory Import

**Status:** STOPPED BEFORE ACTUAL IMPORT — existing importer cannot safely represent all Phase 10E.4 decisions  
**Phase 10E.3:** COMPLETED  
**Phase 10E.4:** COMPLETED  
**Phase 10E.5 actual import:** NOT EXECUTED  
**Database:** `bloodbridge_db` — actual MySQL **8.0.17**, not H2  
**Date:** 11-12-2026  

## 1. Exact stop reason

Phase 10E.4 is complete and contains 10 documented candidates, but its reviewed outcomes cannot all be safely represented by the existing `HospitalDirectoryImportService`. No separately approved importer/source change may be introduced in this phase.

The service checks source ID, then unconditionally skips `EXACT_DUPLICATE`, then unconditionally skips `POSSIBLE_DUPLICATE`. It accepts no per-record `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `DISTINCT_FACILITIES`, or `NEEDS_MANUAL_VERIFICATION` decisions. In particular:

- **CONFIRMED_DUPLICATE (1):** skipped second occurrence is compatible, but actual insertion was not attempted; no merge/delete/alteration is supported.
- **LIKELY_DUPLICATE (1):** no fuller-record choice or contradiction resolution can be applied; raw importer would not merge.
- **DISTINCT_FACILITIES (6):** cannot be selectively rescued from `POSSIBLE_DUPLICATE`; the `name + district + state` check would skip them. They must not simply be excluded merely because names match either; no safe per-record override exists.
- **NEEDS_MANUAL_VERIFICATION (2):** unresolved candidates remain for human review; no automatic first-occurrence insertion or accidental duplicate insertion.
- **Confirmed + likely + unresolved + distinct = 10**, matching Phase 10E.4. No duplicate classification was changed.

Therefore **no safe reviewed final inclusion set can be established without stopping**, and no actual import was attempted. No source, importer, schema, or database change was made. The existing transactional service and authorization safeguards were not bypassed.

## 2. Pre-import verification

### Phase prerequisites

| Check | Result |
|---|---|
| Phase 10E.3 verification report read; status COMPLETED | PASS |
| Phase 10E.4 report read; status COMPLETED | PASS |
| Phase 10E.4 candidate CSV read; exactly 10 rows | PASS |
| Phase 10E.1 import plan read | PASS |
| Phase 10E.2 import-tool report read | PASS |
| `HospitalDirectoryImportService` inspected | PASS |
| `FacilityDirectoryImportController` inspected | PASS |
| `FacilityDirectoryRepository` inspected | PASS |
| `FacilityDirectory` inspected | PASS |
| Cleaned hospital CSV is sole permitted source | PASS |
| Cleaned CSV contains 1,158 records | PASS |
| Final import count established | **STOP** — raw dry-run counts do not reconcile with Phase 10E.4 |
| Six manual-review hospital records excluded | PASS |
| Six manual-review source IDs absent from cleaned source | PASS |
| Six manual-review CSV unchanged across checks | PASS |
| All 87 unverified blood-bank candidates excluded | PASS |
| 87 blood-bank source IDs absent from cleaned source | PASS |
| Blood-bank CSV unchanged across checks | PASS |
| No `BLOOD_BANK` / non-hospital records in cleaned source | PASS |
| `facility_type = HOSPITAL` for all cleaned records | PASS |
| `data_source = HOSPITAL_DIRECTORY_CSV` for all cleaned records | PASS |
| Required name/address/district/state/source-ID fields complete | PASS |
| No duplicate source IDs in cleaned source | PASS |
| Cleaned CSV not changed unexpectedly | PASS — SHA256 `535D886C8A599D8C4B410E796988C4C6E98AB51760287A5DB2A4616DF759CAA6`, matches prior read-only checkpoint and before/after checks |
| Original CSV not changed unexpectedly | PASS — 30,273 original records; read-only checks; no write targeted it |
| Original + cleaned source values not invented or altered | PASS |

### Real MySQL schema and current state

| Check | Result |
|---|---|
| MySQL version | `8.0.17` |
| Database | `bloodbridge_db` |
| Actual MySQL; no H2 fallback | PASS |
| `bb_facility_directory` exists | PASS |
| `bb_facility_directory` schema correct | PASS — 17 columns; `facility_type`, `verification_status`, `data_source`, `source_record_id`, `city`, `latitude`, `longitude`, `contact_email`, `contact_phone`, `name`, `address`, `district`, `state`, `id`, `imported_at`, `linked_hospital_id`, `linked_blood_bank_id`; no schema change |
| `ck_facility_directory_not_both_linked` | PASS — check constraint present |
| FK `linked_hospital_id` → `bb_hospitals.id` | PASS |
| FK `linked_blood_bank_id` → `bb_blood_banks.id` | PASS |
| Foreign key count | **2** |
| Current `bb_facility_directory` count | **0** |
| No unexpected hospital directory records | PASS |
| Directory count known | PASS |

### Existing authorization and account state

- An existing authorized **ADMIN** account authenticated successfully through `/api/auth/login`.
- Account status was `ACTIVE`; role was `admin`.
- No password or access token was printed, saved, committed, or included in this report.
- Password/token were held in memory only and cleared after checks.
- No accounts created; no roles changed; no approvals; no fake hospital/blood-bank accounts.

### Database counts before final dry-run and after

| Table | Before | After dry-run | Change |
|---|---:|---:|---:|
| `bb_facility_directory` | 0 | 0 | 0 |
| `bb_hospitals` | 1 | 1 | 0 |
| `bb_blood_banks` | 2 | 2 | 0 |
| `bb_users` | 5 | 5 | 0 |

These are actual counts in the connected `bloodbridge_db`, not H2. No count differences were observed.

## 3. Duplicate-review decisions

| Recommendation | Count |
|---|---:|
| `CONFIRMED_DUPLICATE` | 1 |
| `LIKELY_DUPLICATE` | 1 |
| `DISTINCT_FACILITIES` | 6 |
| `NEEDS_MANUAL_VERIFICATION` | 2 |
| **Total** | **10** |

Candidate classification reconciliation: **1 EXACT + 9 POSSIBLE = 10**. Original evidence remains in `phase-10e-4-duplicate-review-report.md` and `phase-10e-4-duplicate-candidates.csv`. Nothing was silently deleted, merged, retained, replaced, reclassified, or approved.

| Candidate | Cat. | Source IDs | Hospital name | Recommendation | Reason |
|---:|---|---|---|---|---|
| 1 | POSSIBLE | 31020;31021 | Katwa Nursing Home | NEEDS_MANUAL_VERIFICATION | Same name, district, state and pincode, but different full addresses. One address appears to name a different station/bazaar; no phone, coordinates, or other corroboration resolves whether this is a listing error, duplicate, or separate address/branch. |
| 2 | POSSIBLE | 31014;31025 | Dreamland Nursing Home | DISTINCT_FACILITIES | Same name + district + state only. Addresses, pincodes, and original Location values conflict; no phone or coordinates. Conflicting locality evidence supports separate facilities, but a chain/branch or listing error cannot be ruled out without external verification. |
| 3 | POSSIBLE | 30986;31088 | Eve Land Nursing Home | NEEDS_MANUAL_VERIFICATION | Same name + district + state only. Addresses differ in locality and pincode; spelling similarity Baidyapur More/Baidyapur Nore and shared Kalna reference are insufficient. No phone or coordinates. |
| 4 | POSSIBLE | 31588;31602 | Speed Age Hospital | DISTINCT_FACILITIES | Same name + Kolkata + state only. Chittaranjan Avenue/700073 vs Lake Town/700089; addresses and pincodes conflict. Phone appears only on second. Consistent with separate branches or facilities; not shown duplicate. |
| 5 | POSSIBLE | 31480;31615 | Vasan Eye Care Hospital | DISTINCT_FACILITIES | Same name + Kolkata + state only; one of three source records sharing this key. Nepal Bhattacharjee Street/700026 vs Rajdanga Main Road/700107; address, pincode, and phone differ. Consistent with separate branches/facilities. |
| 6 | POSSIBLE | 31400;31624 | Belle Vue Clinic | LIKELY_DUPLICATE | Same number + street name + pincode; punctuation differs and second address adds Formerly Loudon Street. Second phone list includes first number plus additional numbers; second has contact email and website. Strong likely duplicate, but address is not exactly equal, so not CONFIRMED. |
| 7 | EXACT | 31619;31635 | AMRI Hospitals, Saltlake Annexe | CONFIRMED_DUPLICATE | Exact case-insensitive match on name + full address + state. Other fields differ: contact phone lists, pincode 700098 vs 700091, website; shared phone numbers and contact email. Both source IDs are separate listings; importer exact-duplicate check would skip the second. |
| 8 | POSSIBLE | 31818;31837 | Central Nursing Home | DISTINCT_FACILITIES | Same name + Nadia + state only. Krishnanagar/741101 vs Ranaghat/741201 and different roads; address, pincode, locality, and phone differ. Conflicting evidence supports separate facilities; branch/chain not excluded. |
| 9 | POSSIBLE | 31424;31896 | The Apollo Clinic | DISTINCT_FACILITIES | Same name + Kolkata + state only. Shakespeare Sarani/Theatre Road/700017 vs Salt Lake City Centre/700064; address and pincode conflict. No phone. Consistent with separate branches, but external identity is not verified. |
| 10 | POSSIBLE | 31480;31897 | Vasan Eye Care Hospital | DISTINCT_FACILITIES | Same name + Kolkata + state only; one of three source records sharing this key. Nepal Bhattacharjee Street/700026 no phone vs Andromeda Salt Lake/700064 with phone; address, pincode, and phone conflict. Supports separate branches/facilities, not duplicate. |

### Source IDs called out by Phase 10E.4

- **CONFIRMED_DUPLICATE:** 31619, 31635
- **LIKELY_DUPLICATE:** 31400, 31624
- **DISTINCT_FACILITIES:** 31014, 31025, 31424, 31480, 31588, 31602, 31615, 31818, 31837, 31896, 31897
- **NEEDS_MANUAL_VERIFICATION:** 30986, 31020, 31021, 31088

## 4. Final real-MySQL dry-run

Called only **`GET /api/facilities/import/dry-run`** against real MySQL. The actual execution endpoint was not called. The final dry-run results matched Phase 10E.3 on the unchanged empty `bb_facility_directory`; the mismatch is between raw importer classifications and reviewed Phase 10E.4 decisions.

| Metric | Final result |
|---|---:|
| Total records | **1,158** |
| Eligible records (raw importer proposal) | **1,148** |
| Existing source-ID matches | **0** |
| Exact duplicates | **1** |
| Possible duplicates | **9** |
| Invalid records | **0** |
| Inserted records | **0** |
| Proposed exclusions in raw dry-run | **10** (1 exact + 9 possible) |
| Actual exclusions after stopping | **All 1,158 cleaned records**, because nothing was inserted |
| Actual inserted source IDs | **None** |

Arithmetic reconciliation:

```text
1,148 raw-proposed + 1 exact duplicate + 9 possible duplicates
+ 0 invalid + 0 existing source-ID matches = 1,158

1,148 + 10 = 1,158
```

### Comparison with Phase 10E.4

- Confirmed duplicate second occurrence **`31635`** is not proposed; first occurrence **`31619`** is raw-eligible, but no insertion occurred. Confirming `31635` as duplicate does not resolve which contradictory metadata would be retained; no merge is supported.
- Likely-duplicate **Belle Vue Clinic**: first **`31400`** would be raw-eligible and second **`31624`** would be `POSSIBLE_DUPLICATE`; no fuller-record choice or contradiction resolution can be applied.
- Unresolved Candidate 1: **`31020`, `31021`**; Candidate 3: **`30986`, `31088`**. Raw output cannot preserve both members of each unresolved pair for manual review; no insertion occurred.
- Source IDs called out as `DISTINCT_FACILITIES` are listed above. Raw `POSSIBLE_DUPLICATE` output cannot distinguish them from confirmed/likely/unresolved possible duplicates or rescue only those six.
- Source IDs called out as `CONFIRMED_DUPLICATE`, `LIKELY_DUPLICATE`, `DISTINCT_FACILITIES`, and `NEEDS_MANUAL_VERIFICATION` are complete in Section 3.
- There is no unexplained raw count mismatch. The blocking mismatch is reviewed classification vs current raw importer capability.
- **Proposed eligible in raw output ≠ approved for actual insertion.** The raw `ELIGIBLE` list contains 1,148 IDs but does not encode Phase 10E.4 recommendations; it is retained in Appendix B.

### No accidental inclusion checks

PASS for all of the following because `bb_facility_directory` remained empty and no insertion was attempted:

- Confirmed duplicate not inserted.
- Unresolved candidates not inserted.
- Likely duplicate not inserted.
- Distinct-facility records not inadvertently excluded or included contrary to review; no change either way.
- No blood-bank source IDs in raw proposed list.
- No six manual-review source IDs in raw proposed list.
- Confirmed duplicate second occurrence excluded in raw proposal.
- Unresolved second-occurrence checks passed; both unresolved members are protected by stopping.
- No duplicate source IDs inserted.

## 5. Actual import execution result

| Item | Result |
|---|---|
| Executed actual import | **NO** |
| Attempts | **0**; execute once only; no retry |
| Endpoint called | **NOT CALLED:** `POST /api/facilities/import/execute` |
| Confirmation token sent | **NONE**; `CONFIRM_IMPORT` not sent |
| Authorization safeguards | intact; existing ADMIN verified only for read-only checks/final dry-run |
| Transactional importer used | not invoked; no transaction started |
| Actual inserted count | **0** |
| Rejected/skipped in actual import | none reached import; no inserted/skipped database outcomes; final dry-run raw skipped=10; source inventory marks all 1,158 as not inserted |
| Source IDs actually inserted | **[]** |
| Source IDs actually rejected by actual import | **[]** because no import transaction was attempted |
| Source IDs not inserted in this phase | all 1,158 cleaned hospital IDs + 6 separate manual-review IDs + 87 separate blood-bank IDs |
| Final import count | **0 inserted; no approved final import set can currently be produced without separately approved importer changes** |

### Rejected / skipped records and reasons

1. **1,148 raw-proposed eligible records:** not inserted because phase stopped before actual import; no claim of Phase 10E.4 approval. See Appendix A/B.
2. **1 CONFIRMED_DUPLICATE:** duplicate second occurrence must not be imported; first occurrence handling and contradictory metadata need separate review; no merge.
3. **1 LIKELY_DUPLICATE:** likely same clinic; retained-record/fuller-data and contradiction choices unresolved; no accidental duplicate.
4. **6 DISTINCT_FACILITIES:** currently possible-duplicate checks would skip; no per-record override; shared name alone neither proves duplicate nor permits bypass.
5. **2 NEEDS_MANUAL_VERIFICATION:** insufficient evidence; preserve both members; manual verification required.
6. **Six manual-review hospital records:** separate excluded source; missing address/manual review; not in hospital CSV.
7. **87 unverified blood-bank candidates:** separate excluded source; not hospitals; not read by importer; source identity not verified.
8. **No invalid records** in cleaned hospital CSV. No additional rejection reasons were returned by final dry-run.

## 6. Post-import verification

**No import occurred.** Checks below verify unchanged state; no item is falsely reported as a completed post-import check.

| Requirement | Result | Evidence |
|---|---|---|
| Actual imported row count | **0** | Directory count 0→0 |
| All imported records `facility_type = HOSPITAL` | **Vacuously no imported records; source check PASS** | all 1,158 source records are `HOSPITAL`; no inserted row to verify |
| All records `verification_status = PENDING` | **No imported PENDING records; no approvals** | directory empty; importer would explicitly set `PENDING`; nothing auto-approved |
| Correct `data_source` | **No inserted records to verify; source check PASS** | would be `HOSPITAL_DIRECTORY_CSV`; all source `data_source` correct; no inserted `data_source=...` rows to query |
| Correct `source_record_id` | **No inserted records to verify; source check PASS** | source IDs unique and retained; no inserted IDs; no duplicates created |
| No confirmed duplicate imported | PASS | directory empty; no insertion attempted |
| No unresolved candidate imported | PASS | directory empty; no insertion attempted |
| No likely duplicate inadvertently imported | PASS | directory empty; no insertion attempted |
| No `DISTINCT_FACILITIES` accidentally changed | PASS | no source/data/importer change; no insertion attempted |
| No blood-bank records imported | PASS | directory empty; no insertion attempted; 87 excluded |
| Six manual-review records remain excluded | PASS | not in cleaned source; no insertion attempted; separate CSV unchanged |
| Missing `city` remains NULL rather than invented | PASS for unchanged directory; no inserted rows | importer would set `city=null`; no `city` fabricated |
| Missing `latitude` / `longitude` remain NULL | PASS for unchanged directory; no inserted rows | importer would set both null; no geocoding |
| Missing `contact_email` remains NULL | PASS for unchanged directory; no inserted rows | importer would set `contactEmail=null`; no invented email; source email on some unrelated records not invented |
| No `linked_hospital_id` / `linked_blood_bank_id` created | PASS | directory empty; importer would leave both null; no fake links |
| `bb_hospitals` unmodified | PASS | before=1 after=1; no write attempted |
| `bb_blood_banks` unmodified | PASS | before=2 after=2; no write attempted |
| `bb_users` unmodified | PASS | before=5 after=5; no account/role changes |
| Schema unmodified | PASS | no schema operation; verified correct existing schema |
| Source CSVs unmodified | PASS | original/cleaned/review/blood source hashes/counts checked; no write targeted sources |
| Java source unmodified | PASS by Phase action | no Java write; no importer modification |
| React/frontend unmodified | PASS by Phase action | no frontend write; unrelated pre-existing working-tree changes left untouched |
| Public API returns only `APPROVED` | PASS | `FacilityDirectoryController.listApproved`; `FacilityDirectoryService` approved-only repository query; read-only `GET /api/facilities?size=1000` succeeded |
| No `PENDING` records publicly exposed | PASS | `totalElements=0`; no `PENDING` content; approved-only API; nothing auto-approved |

**Conditional importer checks, not actual post-import claims:** if a separately approved safe import later runs, verify actual inserted count, `PENDING`, `HOSPITAL`, `HOSPITAL_DIRECTORY_CSV`, source IDs, no duplicate source IDs, null missing fields, unchanged account tables, unchanged schema, and approved-only public exposure. Current verified facts are all unchanged/empty.

## 7. Errors, warnings, and limitations

### Blocking findings

- `DISTINCT_FACILITIES` cannot be represented selectively by current importer.
- `LIKELY_DUPLICATE` cannot choose which listing/fuller record to retain or resolve contradictory metadata.
- `NEEDS_MANUAL_VERIFICATION` records require human verification.
- `CONFIRMED_DUPLICATE` handling is only partly compatible; actual import cannot proceed safely with reviewed decisions unchanged.
- Unresolved/likely/confirmed/distinct classifications are not accepted per record.
- Final exact inclusion set cannot be established under current safeguards.
- No remediation is proposed here; any importer change, source correction, merge, duplicate policy, or external verification needs separate explicit approval.

### Runtime warnings / errors

- **No application error, database error, transaction rollback, or import failure occurred because no import was attempted.**
- **No runtime warnings from Spring Boot/MySQL for final checks.**
- Local read-only command-construction/check issues encountered during verification were corrected; no source/data effects. These are not application warnings.
- Temporary accidentally created **empty** directories from a PowerShell `md` alias collision were removed; repository root was restored. No files inside those directories existed.
- Git repository already contains unrelated pre-existing working-tree changes in frontend/tracked files; they were not made, modified, reverted, or included in this phase.
- No external verification was used; no unsupported claims are made.

### Data limitations preserved

- No invented city, address, coordinates, email, phone, contact, source ID, district, discipline, website, or facility facts.
- No geocoding; no source `0` placeholders promoted; original `\n`, punctuation, spelling irregularities, conflicts, and blank values remain in source.
- Cleaned `city`, `latitude`, `longitude`, and `contact_email` are not fabricated; importer would leave `city`, `latitude`, `longitude`, `contact_email` null; source `contact_phone` would be copied only if present.
- Missing `contact_phone` remains null; no phone invention.
- Original and cleaned source records remain unchanged.
- No blood-bank source is considered; `wbhealthresult.in` remains unverified; no blood-bank candidates.

## Appendix A — Complete cleaned-hospital inclusion / exclusion inventory

Actual inserted source IDs: **none**. `PROPOSED_ELIGIBLE_NOT_IMPORTED` means raw final dry-run `ELIGIBLE`, not Phase 10E.4 approval; actual import stopped.

| Source ID | Hospital name | District | Disposition | Reason |
|---|---|---|---|---|
| 30884 | May Fair Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30885 | New Saraju Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30886 | Eskag Sanjeevani | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30887 | Irimed Clinics License Astha Medical Services | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30888 | Sanjeevani Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30889 | Zenith Point Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30890 | Deeamland Nursing Home (Only Kolkata Police) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30891 | Dreamland Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30892 | Five Point Micro Surgery Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30893 | Lb Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30894 | Nabajiban Hospital Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30895 | New Nirnoy Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30896 | North Calcutta Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30897 | Serum Sristi Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30898 | Sterling Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30899 | Welland Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30900 | Ashirvad Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30901 | Guru Tegh Bahadur Medical Service Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30902 | Jitendra Narayan Ray Sishu Seva Bhawan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30903 | North Land Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30904 | North View Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30905 | Recovery Nursing Home P Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30906 | Sevalaya | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30907 | Shakambari Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30908 | The Leprosy Mission Permananda Memorial Leprosy Ho | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30909 | Asharam Bhiwaniwalla Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30910 | Aurobindo Netralaya | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30911 | Jeevan Jyoti Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30912 | Marwari Relief Soceity Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30913 | Matri Mangal Pratishthan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30914 | Shree Vishudhanand Hospital and Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30915 | Aparna Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30916 | Dr. R. Hasan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30917 | Dum Dum Municipal Specialised Hospital(Expension Project) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30918 | North Point Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30919 | Orbit Eye Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30920 | Tulip Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30921 | Des Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30922 | Dum Dum Eye Microsurgery Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30923 | Eves Clinic Nursing Home and Poly Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30924 | Critical and Trauma Care Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30925 | Lab-O-Aid Eye Micro Surgery Unit | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30926 | Paradise Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30927 | Rog Mookti | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30928 | Astha Medical Service Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30929 | Binayak Imaging And Diagnostic Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30930 | Medicave Diagnostic Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30931 | Maa Sarada Maternity and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30932 | Mon Psychiatric Nursing Home Trust | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30933 | Matri Sadan-O-Swasthya Kendra General Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30934 | Monorama Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30935 | Care Hospital Of Medicare Co-Operative Society | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30936 | Medicare Hospital Of Medicine Co-Op Society | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30938 | Shushruta Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30939 | Dum Dum Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30940 | Ils Hospitals - Dumdum | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30941 | Baranagar 56 State General Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30942 | Bankura Seva Niketan Hospital - Bankura | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30943 | Biswarupa Maternity And Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30944 | City Nursing Home,Bankura | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30945 | Dr. Manik Chandra Nandys Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30946 | Hardik Medical Diagnostic Cnter Pvt Ltd -Bankura / Dr. R. B. Sarkar Memorial Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30947 | Hope Medicare (Chandradoy Sales And Services Pvt. Ltd.) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30948 | Jibandeep Nursng Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30949 | Life Line Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30950 | Maa Mahamaya Maternity and Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30951 | Memorial Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30952 | Muktakeshi Arogya Niketan | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30953 | Nityananda Arogya Niketan | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30954 | Ramakrishna Charitable Dispensary And Netralaya | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30955 | Saviera Maternity and Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30956 | Souren Eye Clinic and Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30957 | Dr B N Dutta Medical Center | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30958 | Dr R B Sarkar Memorial Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30959 | Dr S B Ray Memorial Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30960 | Jeeban Suraksha Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30961 | Little Hearts Diagnostic Centre And Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30962 | Cure Home Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30963 | Lake View Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30964 | Newland Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30965 | Panacea Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30966 | Basali Maternity And Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30967 | Matribedi Shamayita Jeeban Surya | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30968 | Camelia Health And Eye Care | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30969 | Khristya Seba Niketan | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30970 | Perorgari Gramin Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30971 | Bankura Lions Eye Care Centre | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30972 | Shakti Purna Arogya Niketan | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30973 | Glocal Hospital | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30974 | Gopinath Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30975 | Saktipura Arogya Niketan | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30976 | Sonamukhi Pragati Netralaya | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30977 | Srinibas Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30978 | Vijoy Krishna Nursing Home | Bankura | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30979 | Anandalok Charitable Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30980 | B.C.C.U | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30981 | Barddhaman Lions Sisu Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30982 | Chittaranjan Advanced Medical Refferal Institute(Camri) | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30983 | Chittaranjan Ultrasonography and Echo Clinic, Burdwan | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30984 | Diplomat Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30985 | Dr. Bimal Krishna Chatterjee | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30986 | Eve Land Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30987 | Government Of West Bengal, Durgapur | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30988 | Greenland Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30989 | H.L.G Memorial CharitablehospitalandRes.Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30990 | Hk Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30991 | Jeevan Deep Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30992 | Kalpataru Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30993 | Kalyani Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30994 | Lions Eye Care Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30995 | Matri Kalyan Nursing Home Pvt. Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30996 | Nayonika Eye Care Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30997 | Nightingale Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30998 | Parijat Sevalay Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 30999 | Park Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31000 | Sabitri Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31001 | Sharanya Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31002 | Shyam View Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31003 | Sishumangal Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31004 | The Amala Arogya Niketan and Polyclinic | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31005 | The Lifeline Nursing Homeand Poly Clinic | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31006 | Burdman Critical Care Unit Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31007 | Burdwan Municipal Health Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31008 | Ct Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31009 | Meditech Medical Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31010 | Niranjan Smriti Kalyan Kendra Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31011 | Sebalaya Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31012 | Skylark Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31013 | Subodh Sankar Sebayatan | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31014 | Dreamland Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31015 | Megha Eye Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31016 | Adarsh Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31017 | Shyamsundar Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31018 | Lions Club Of Gushkora Town Ram Kumar Agarwal Memorial Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31019 | Arogya Niketan Clinic and Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31020 | Katwa Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31021 | Katwa Nursing Home | Bardhaman | SKIPPED_DUPLICATE | Phase 10E.4 NEEDS_MANUAL_VERIFICATION; POSSIBLE; candidate 1; Same name, district, state and pincode, but different full addresses. One address appears to name a different station/bazaar; no phone, coordinates, or other corroboration resolves whether this is a listing error, duplicate, or separate address/branch. |
| 31022 | Debipur Netralaya Pvt Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31023 | Radharani Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31024 | Repose Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31025 | Dreamland Nursing Home | Bardhaman | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 2; Same name + district + state only. Addresses, pincodes, and original Location values conflict; no phone or coordinates. Conflicting locality evidence supports separate facilities, but a chain/branch or listing error cannot be ruled out without external verification. |
| 31026 | Vivek Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31027 | West End Nursing Home and Maternity Center | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31028 | Lions Care Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31030 | Damodar Valley Corporation | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31031 | Dtps Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31032 | Bidhan Niramoy | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31033 | Eye Clinic | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31034 | Gouri Devi Hospital and Research Institute | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31035 | Heritage Clinic and Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31036 | The Mission Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31037 | Vivekananda Hospital Pvt Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31038 | Disha Eye Hospitals And Research Centre Pvt Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31039 | Sri Ram Health Care | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31040 | Dr.B.C.Roy Medical Institute | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31041 | Durgapur Cityclinic And Nursing Home Pvt Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31042 | Elan View Nursinf Home Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31043 | Presidency Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31044 | Vivekananda Nethralaya | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31045 | Asansol Metropolitan Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31046 | Asnsol Eye Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31047 | Bengal Homoepathic Medical College Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31048 | Maa Durga Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31049 | Mehi Diagnostic Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31050 | Asansol West-End Clinic and Nursing Home Pvt.Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31051 | Daffodil Medical Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31052 | Drishti Eye Hospital (A Unit Of Drishti Eye Hospital Pvt. Ltd.) -Asansol | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31053 | H L G Memorial Charitable Hospital and Research Institute | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31054 | Hill View Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31055 | Jeevan Arogya Nursing Home Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31056 | Kamalalaya Hospital (P) Ltd., | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31057 | Nayan Eye Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31058 | New Eveland Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31059 | Satellite Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31060 | Sebayan Matri Sadan | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31061 | The New Florence Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31062 | West-End Clinic and Nursing Home Pvt Ltd | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31063 | Punardristee Eye Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31064 | Diamond Hospital Pvt.Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31065 | Astha Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31066 | Drishti Eyeand Retina Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31067 | Midway Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31068 | Burnpur Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31069 | Reliable Medi-Care Center Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31070 | K G Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31071 | Asansol Medical Centre(P)Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31072 | Agarwal Memorial Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31073 | B.Cmemorial Health and Research Instt | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31074 | B.N.Agarwal Memorial Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31075 | Benoy Chowdhury Memorial Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31076 | Kumar P. N Malaiah Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31077 | Anandalok Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31078 | Raniganj Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31079 | Seba Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31080 | Seva Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31081 | Agrawal Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31082 | Kamalaya Hospital Extension | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31083 | Ukhra K.P. Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31084 | Kalyan General Hospital | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31085 | Paramananda Mission Health Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31086 | Lions Seva Eye Clinic | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31087 | Darshan Eye Foundation | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31088 | Eve Land Nursing Home | Bardhaman | SKIPPED_DUPLICATE | Phase 10E.4 NEEDS_MANUAL_VERIFICATION; POSSIBLE; candidate 3; Same name + district + state only. Addresses differ in locality and pincode; spelling similarity Baidyapur More/Baidyapur Nore and shared Kalna reference are insufficient. No phone or coordinates. |
| 31089 | Kalna Eye Care Centre | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31090 | Merina Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31091 | New Ambika Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31092 | New Appolo Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31093 | New Life Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31094 | Suraha Nursing Home Pvt. Ltd. | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31095 | Dakshin Damodar Nursing Home | Bardhaman | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31096 | D.B.M Suri Lions Eye Hospital | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31097 | Indralok Speciality Centre | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31098 | Joy Durga Nursing Home and Diagnostic | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31099 | Modern Diagnostics And Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31100 | Nayonika | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31101 | Swastik Clinic and Seva Sadan Pvt Ltd | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31102 | Suri Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31103 | Glocal Hospital | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31104 | Glocal Hospital - Suri | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31105 | Life Line Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31106 | Iswarpur Susthya Eye Care and Social Welfare Institute | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31107 | Addyasakti Medical Centre | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31108 | Bolpu Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31109 | Glocal Hospital - Bolpur | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31110 | New Life Nursing Home (Bolpur) | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31111 | Santiniketan Nursing Home and Diagonostic Center | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31112 | Tagore Eye Care Centre | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31113 | Vivekananda Netralaya | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31114 | K.R.Nursing Home and Diagnostic Center | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31115 | Jyoti Nursing Home - Rsby | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31116 | Dr N C Dutta Memorial Hospital - Rsby | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31117 | National Diagnostic and Nursing Home - Rsby | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31118 | Niramoy Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31119 | Asha Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31120 | Asirwad Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31121 | H C Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31122 | Netronir | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31123 | Pratap Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31124 | South View Nursing Home | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31125 | Ram Mohan Mission Eye Hospital | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31126 | Ram Mohan Mission Eye Hospital - Rsby | Birbhum | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31127 | Cooch Behar Eye Care and Research Centre Pvt. Ltd. | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31128 | Jeeban Deep Nursing Home | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31129 | Joylakshmi Nursing Home | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31130 | Poly Clinic Hospital | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31131 | Shila Nursing Home (Only Kolkata Police) | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31132 | Subham Hospital and Diagnostic Centre (P) Ltd. | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31133 | Astha Seva Sadan- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31134 | Dinhata Nursing Home- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31135 | Marina Nursing Home- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31136 | Aryogya Niketan Nursing Home- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31137 | Mathabhanga Eye Care Centre | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31138 | Mili Nursing Home- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31139 | Roy Nursing Home- Rsby | Cooch Behar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31140 | Basu`S Clinic | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31141 | Bbs Aastha ( Madan Ganga Nursing Home ) | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31142 | Bbs Astha Madanganga Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31143 | Chetna Clinic Cum Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31144 | Dr K N Chatterjee Memorial Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31145 | Kejriwal's Stone Clinic and Kidney Care Centre - Siliguri | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31146 | Madan Ganga Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31147 | Maya Sanyal Clinic and Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31148 | Mitra`S Clinic and Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31149 | New Ramkrishna Seva Sadan | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31150 | Roy`S Clinic | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31151 | Sunrise Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31152 | Medica North Bengal Clinic | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31153 | North Bengal Neuro Research Centre Pvt. Ltd | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31154 | Dr. Malay`S Hospital and Neurosciences Centre | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31155 | Heritage Hospital( A Unit Of Mentovinimavi Pvt Ltd ) | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31156 | Paramount Hospital Pvt Ltd | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31157 | Dr. Chhang`S Super Speciality Hospital Pvt.Ltd | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31158 | Neotia Getwel Healthcare Centre | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31159 | North Bengal Medical Centre and Care | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31160 | Dooars And Darjeeling Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31161 | Mariam Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31162 | Yuma Nursing Home and Diagnostic Centre P Ltd | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31163 | Adarsha Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31164 | Kalimpong Clinic | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31165 | Seva Sadan Hospital | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31166 | Maternity and Nursing Home | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31167 | Shanti Swasthalaya and Anusandhankendra Pvt. Ltd. | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31168 | Navjeevan Hospital and Rural Health Care Centre | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31169 | Rangapani Cancer Hospital (A Unit Of North Bengal Oncology Centre Pvt Ltd ) - Darjeeling | Darjeeling | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31170 | Balurghat Poura Hospital And Matri Sadan | Dinajpur Dakshin | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31171 | Basanti Seva Kendra - Dinajpur | Dinajpur Dakshin | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31172 | Majumder Nursing Home | Dinajpur Dakshin | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31173 | Nivedita Sevasadan | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31174 | Upasam Nursing Home(P) Ltd. | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31175 | Alam Nursing Home | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31176 | Dr. Guha Maternity And Diagnostic Centre Private Limited | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31177 | Islampur Health Point and Diagnostics | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31178 | Paul Clinic | Dinajpur Uttar | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31179 | Bose Eye Microsurgery and Laser Centre Pvt Ltd | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31180 | Emlc Eye Microsurgery and Laser Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31181 | Eye Micro Surgery And Laser Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31182 | R.M.Eye Foundation | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31183 | Shanti Niketan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31184 | Sunayan Eye Care and Surgery | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31185 | Amala Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31186 | Chandannagore (S D ) Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31187 | Chinsurah Medicare Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31188 | Health Point Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31189 | Hindmotor Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31190 | Khanakul Rural Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31191 | Kondapalli Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31192 | S.E. Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31193 | Seva Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31194 | Sur Clinic Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31195 | A. B. Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31196 | Dr. Syamal Kumar Pandey | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31197 | Jongipara Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31198 | The Saviour Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31199 | Kanak Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31200 | Ankur (Bhadreswar Municipal Hospital) | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31201 | Extent Medical and Surgical | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31202 | Meditek Center | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31203 | Mothers` Home Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31204 | Pandey Sebayan Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31205 | Dishari (Esopd and Maternity Home) | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31206 | Monoranjan Seba Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31207 | Anondamoy Seva Niketan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31208 | Diamond Eye-O-Health Care Society | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31209 | Asit Kumar Dey Memorial Crossland Diagnostic Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31210 | Bhadreswar Municipal Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31211 | Care Concern Hospital Pvt. Ltd. | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31212 | Netra Deep Eye Care Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31213 | Netra Kiran Eye Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31214 | Paramount Heath Care | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31215 | Punarnetra Eye Care and Surgical Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31216 | Serampur Surgical Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31217 | U B Helpline Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31218 | United Nursing Home (P) Ltd. | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31219 | Disha Eye Hospital (Hooghly) Pvt. Ltd - Sheoraphuli | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31220 | Mamata Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31221 | Seva Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31222 | Kamala Ray Hospital Private Limited | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31223 | Re - Life Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31224 | The Care (Uttarpara Nursing Home) | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31225 | Das Gupta Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31226 | Jerambhai Hospital and Medical Institute | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31227 | Park Medicare Centre Pvt Ltd | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31228 | Vasan Eye Care Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31229 | Arogya Niketan Pvt Ltd | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31230 | Nilima Matri Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31231 | Sunayan Eye Clinic and Micro Surgery Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31232 | We Care Nursing Home And Diagnostic Centre - Hooghly | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31233 | Vivekananda Seva Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31234 | New Matri Seva Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31235 | Calcutta Lions Ramkrishnabati Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31236 | Health Point Nursing Home and Diagnostic Centre | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31237 | Jeevandeep Seva Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31238 | Swasthika Nivas Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31239 | Karunamoyee Eye Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31240 | Nilkantha Diagnostic and Cure Center Pvt Ltd | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31241 | Rajpati Seba Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31242 | Seva Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31243 | Tarakeshwar Karunamoyee | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31244 | City Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31245 | Gita Seva Sadan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31246 | Uttarpara State General Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31247 | Arogyalok Seba Niketan | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31248 | Dr. S.K.M. Eye Hospital | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31249 | New Life Nursing Home (Hoogly) | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31250 | Jyotirmoyee Arogya Bhaban | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31251 | Pankajini Nursing Home | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31252 | Arunodaya Health Care | Hooghly | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31253 | Alpha Medical Services Pvt. Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31254 | Anjali Eye Center | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31255 | Arcadia Nursing Home [Pvt.] Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31256 | Ashoka Polyclinic and Nursing Home (P) Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31257 | Bansal Nursing Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31258 | Belur Sramajibi Swasthya Prakalpa Samity | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31259 | Bivek Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31260 | Care and Cure Polyclinic Cum Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31261 | Debsishu Nursing Home Pvt. Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31262 | District Hospital Howrah | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31263 | Dristi Eye Foundation | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31264 | Dristideep Eye Foundation | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31265 | Habra Nursing Home | 24 Pargs (N) | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31266 | Henry Grey Nursing Home and Poly Clinic | 24 Pargs (N) | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31267 | Howrah Lions Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31268 | Howrah Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31269 | Jeevan Jyoti Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31270 | Kumar Maternity Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31271 | Micro-Surgical Eye Clinic and Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31272 | Mitra Snagh Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31273 | People Meditreat Pvt Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31274 | Swasti Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31275 | Vasan Eye Care Hospital - Howrah | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31276 | Watkins Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31277 | D.B. Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31278 | Life Care Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31279 | M.B. Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31280 | Mandelia Maternity and Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31281 | Medicare Clinic Pvt. Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31282 | Shree Jain Hospital And Research Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31283 | Smt. Sarla Pahwa Memorial Eye Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31284 | Bagchi Seva Sadan | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31285 | Basu Maternity | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31286 | Chokher Aloy | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31287 | F. C. Bagchi Seva Sadan | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31288 | Palview Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31289 | S.C. Bagchi Arogya Sadan Pvt.Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31290 | Dr Hari Har Roy Clinic | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31291 | Harekrishna Nurshing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31292 | Narayana Hrudayalaya Eye Hospital - Howrah | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31293 | Shiny Swadha Eye Care | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31294 | Udit Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31295 | Astha Medical Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31296 | Indus Nursing Home Pvt. Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31297 | West Bank Hospital (Meridian Medical Research and Hospital Ltd.) | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31298 | Benuban Health Care and Diagnostics Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31299 | Howrah District Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31300 | Netra Jyoti Eye Care Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31301 | Micro Point | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31302 | Barasat Care and Cure Hospital (Only Kolkata Police) | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31303 | Liluah (Tl Jaiswal ) Sg Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31304 | Udaynarayanpur Matri Sadan and Polyclinic | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31305 | Blue Bell Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31306 | Disha Eye Care | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31307 | Gabberia Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31308 | Green View Clinic Pvt Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31309 | Jan Seva Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31310 | Mission Medical Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31311 | Sebayan Nursing Services Pvt. Ltd. | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31312 | Mondal Medical Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31313 | Singh Medicare Institute P Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31314 | Hac India Limited | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31315 | Health Guard Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31316 | New Eden Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31317 | Wellcare Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31318 | Blue- View Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31319 | Care and Cure Nursing Home, Uluberia | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31320 | Howrah Lions Hospital-Jaduberia | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31321 | Ideal Clinic and Hospital (Pvt) Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31322 | Life Care Hospital and Clinic | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31323 | Sanjiban Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31324 | Sister Nibedita Hospital | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31325 | Treat Well Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31326 | Uposom Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31327 | Manisha Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31328 | Bankra Central Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31329 | Bargachia Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31330 | Jibak Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31331 | Domjur Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31332 | Hazra Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31333 | Apanjan Nursing Home Pvt Ltd | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31334 | Sonalata Milan Sangha Village Health Centre | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31335 | Islamia Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31336 | Star Nursing Home | Howrah | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31337 | Arogya Niketan Nursing Home | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31338 | Anandaloke Medical Research Centre Pvt Ltd | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31339 | Eveland Clinic Pvt Ltd | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31340 | Jalpaiguri Eye Foundation | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31341 | St Mary Nursing Home | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31342 | Touch Nursing Home Pvt Ltd | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31343 | Jeevan Suraksha Nursing Home- Rsby | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31344 | Nripen Mitra and Sovana Mitra Seva Samity Eye Hospital | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31345 | Ulb BPHC Hospital (Gov. Hospital) | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31346 | Alipurduar Lions Eye Hospital | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31347 | Green Land Nursing Home | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31348 | Marina Medical Centre Private Limited - Jalpaiguri | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31349 | St Marys Nursing Home | Jalpaiguri | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31350 | Centre Point Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31352 | Complete Care | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31353 | Dhanwantary Medicare and Research Centre P Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31354 | Dr Das Nursing Home Diagnostics andResearch Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31355 | Dr. Hasem Ali | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31356 | Girdharlal Hansraj Kamani Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31357 | Goodwill Welfare Association Seva Sadan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31358 | J. and P. Hemani Memorial Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31360 | Seva Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31361 | Southern Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31362 | Spandan Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31363 | Vaishnawi Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31364 | Apex Clinic Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31365 | Dr. M. N. Chatterjee Memorial Eye Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31366 | Federation Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31367 | Life-Line Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31368 | Maple Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31369 | Sree Krishna Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31370 | Svs Marwari Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31371 | Baranagore Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31372 | C I T Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31373 | Department Of Health and Family Welfare | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31374 | East Calcutta Clinic and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31375 | Hp Poddar Memorial Clinic And Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31376 | I D and B G Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31377 | Poorva Eye Care | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31378 | Srijoni Healing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31379 | Vivekananda Eye Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31380 | The Calcutta Medical Complex | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31381 | Arham Clinics | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31382 | Islamia Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31383 | Kalidas Mullick Sebayatan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31384 | Seba Niketan Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31385 | Circular Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31386 | Gamma Spect- Imaging and Diagnostic Center Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31387 | Micro Phaco Surgery Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31388 | Remedy Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31389 | Rit-Tik Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31390 | S. S. M. B. Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31391 | Saviour Clinic Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31392 | Merryland Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31393 | Angel Maternity and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31394 | Life Line Diagnostic Centre And Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31395 | Mayflower Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31396 | Netaji Subhash Chandra Bose Cancer Reasearch Inst | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31397 | Ripon Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31398 | Royd Nursing Home and Healthcare Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31399 | Sanjeevani Health Care Services | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31400 | Belle Vue Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31401 | Bhagirathi Neotia Woman And Child Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31402 | Calcutta Pay Clinic and Hospital Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31403 | Dilkusha Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31404 | East End Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31405 | Ekta General Hospital Cricitical Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31406 | Eye Care And Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31407 | Farsight Eye Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31408 | Gamma Centauri Health Care P Ltd., | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31409 | Good Samaritan Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31410 | Harvard Medicare And Research Institute (P) Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31411 | Institute Of Child Health Trust | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31412 | Institute Of Neuro Sciences Kolkata | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31413 | Islamia Medical Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31414 | Kimber Maternity and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31415 | Mb Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31416 | Mission Of Mercy Hospital And Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31417 | Mp Birla Eye Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31418 | Neotia Diagnostics Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31419 | New Union Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31420 | Park Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31421 | Sana Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31422 | Stallard Eye Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31423 | T R A General Hospital - Kolkata | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31424 | The Apollo Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31425 | A Hamid S Clinic Maternity and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31426 | Unipon Hospital and Medical Sciences Pvt.Ltd -Kolkata | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31427 | Acharya Srimat Yogesh Brahmachari Charitable Eye Clinice | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31428 | Apollo Gleneagles Heart Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31429 | Athena Eye Care | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31430 | B.K.Dutt Memorial Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31431 | Beckbagan Nursing Home (P) Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31432 | Citizens` Clinic Private Limited | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31433 | Deshari Complete Eye Care | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31434 | Dr Nihar Munshi Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31435 | Implant's Better Sight Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31436 | Lions Club Of Calcutta Metropolitan Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31437 | Mediview Nursing Home (P) Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31438 | Micro Surgery Day Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31439 | Mood | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31440 | Repose Clinic and Research Centre Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31441 | The Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31442 | The Medicure | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31443 | Vivekananda Eye Care | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31444 | Amrapalli Medical Centerand Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31445 | B.B.Eye Fondation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31446 | Fortis Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31447 | K B Heart Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31448 | Kshetra Nath Memorial Clinic Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31449 | New Vision Laser Centers | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31450 | S.S.K.M. Hospital and Ipgme and R | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31451 | Samaritan Clinic (P) Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31452 | Sambhu Nath Pandit Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31453 | Shree Netra Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31454 | Sri Sri Lakshi Narayan Trust Maternity Home and Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31455 | The Orthopaedic And Fructure Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31456 | Wockhardt Medical Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31457 | Ekbalpur Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31458 | Labbaik Medical Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31459 | Mandakini Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31460 | Medi Citi Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31461 | Netaji Nursing Home And Diagnostice Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31462 | Port View Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31463 | Ayub Ansari Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31464 | Garden Reach Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31465 | Bangurinstitute Of Neuroscience and Psychiatry | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31466 | Dr. D.S.Chopra | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31467 | Relief Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31468 | Ashutosh Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31469 | Chittaranjan National Cancer Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31470 | Elite Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31471 | Eveland Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31472 | Microlap Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31473 | N.C.Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31474 | Palm Springs | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31475 | Paramount Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31476 | Probal Eye Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31477 | Rama Krishna Mission Seva Pratisthan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31478 | Ramakrishma Sarada Mission Matri Bhavan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31479 | Symbios Medical Devices P Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31480 | Vasan Eye Care Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31481 | Bellona Nursing Home And Diagnostic Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31482 | Bm Birla Heart Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31483 | Command Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31484 | Kothari Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31485 | Advanced Medicare and Research Institute Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31486 | Aesthetic Dental Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31487 | Amri Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31488 | Amulya Jyoti Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31489 | Bn Basu Memorial Clinic Appolo Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31490 | Calcutta Heart Research Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31491 | City Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31492 | Grandview Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31493 | Healing Touch Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31494 | Himalaya Vision Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31495 | Implant House Laser and Diagnostic Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31496 | Infirmary Orthopaedic Centre and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31497 | Lake Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31498 | Mira Memorial Clinic Parivate Limited | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31499 | Mohan Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31500 | Nemesis Eye Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31501 | Ng Medicare And Calcutta Hope Infertility Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31502 | Omega Optics | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31503 | Oxford Medical Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31504 | Park Site Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31505 | Premier Nursing Home Surgical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31506 | Prince Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31507 | Ramesh Chandra Sen Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31508 | Shee Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31509 | Smile And Profile Dental Treatment Centre Private | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31510 | South Calcutta Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31511 | Sree Krishna Nursing Home Co Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31512 | The Gariahat Kidney Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31513 | Wockhardt Hospital and Kidney Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31514 | Dhakuria Sree Ramkrishna Sebasram Prasutiagar and Sishu Mangal Pratisthan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31515 | Rg Stone Urology And Laparoscopy Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31516 | Dg Medicals | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31517 | Dr. Mina Majumder Seva Mandir Pvt. Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31518 | Kpc Medical College And Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31519 | Red Plus Society Opd and Day Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31520 | Capitol Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31521 | Debdoot Sevayan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31522 | M. R. Bangur Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31523 | Medline Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31524 | Rsv Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31525 | Santosh Clinics | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31526 | Shankarnath Dialysis Centre and Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31527 | Swiss Park Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31528 | Good Earth Medical Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31529 | James Long Clinic Pvt Limited | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31530 | Mohanananda Brahmachari Sishu Seva Pratisthan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31531 | Pratihar Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31532 | Tarangini Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31533 | Vidyasagar, S.G.Hospital(Behala) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31534 | Hope Kolkata Foundation (General Hospital) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31535 | South Suburban Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31536 | Lions North Kolkata Hospital and Medical Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31537 | Revival Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31538 | The Mother Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31539 | Silver Line Eye Hospital And Res Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31540 | Don View Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31541 | R-Fleming Hospital / Zodiac Medicare and Hospital Pvt.Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31542 | Swastik Seva Sadan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31543 | Acharya Durga Prasanna Paramahamsa Sevayatan | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31544 | Dakshinee Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31545 | Kumar Surgical And Laparoscopic Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31546 | Sevangan Medical Complex | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31547 | Udayan Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31548 | Arogya Maternity And Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31549 | Bp Poddar Hospital And Medical Research Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31550 | Kolkata Port Trust Centenary Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31551 | Rchid Skin Klinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31552 | Shradha Health Care Pvt. Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31553 | Siddhi Multi Speciality Ayurveda Hospital and Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31554 | Arogya Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31555 | Charring Cross Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31556 | Emily Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31557 | Eye Foundation And Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31558 | Florid Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31559 | North City Hospital And Neuro Institutue Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31560 | Orchid Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31561 | Orthopaedic Centre Kankurgachi | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31562 | Rameswara Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31563 | Ramkrishna Medical Complex Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31564 | Shusrusha Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31565 | V.I.P. Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31566 | Kolkata Women`S Clinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31567 | Vivekananda Hospital and Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31568 | Sakuntala Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31569 | Bangur Medicare Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31570 | Cancer Centre Welfare Home and Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31571 | Devout Nursing Homepvt Ltd (Sanjiboni) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31572 | Dm Hospitals Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31573 | Love Bailey Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31574 | Prima Orthopaedic Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31575 | Saroj Gupta Cancer Centre And Research Institute ( Formerly Known As Cancer Centre Welfare Home And Research Institute ) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31576 | Suburban Eye Microsurgery Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31577 | Swadesh Basu Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31578 | Cure Centre Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31579 | Dr. Simantan Basu | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31580 | Himalaya Optical | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31581 | Jodhpur Park Nursing and Maternity Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31582 | Kd Cure S C Das Memorial Medical and Research Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31583 | Sri Aurobindo Seva Kendra | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31584 | St Marys Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31585 | Netra Sevasram | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31586 | Princep Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31587 | Govt Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31588 | Speed Age Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31589 | The Sherwood Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31590 | Apex Institute Of Medical Science | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31591 | Cosmos Hospital Unit - T Health Care Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31592 | Narayana Smiles | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31593 | Sunetra Eye and Family Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31594 | Swarnabhumi Siddhi Ayurcare | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31595 | Ivf and Infertility Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31596 | City Rand Medical Service | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31597 | Vivekananda Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31598 | Alokon Eye Care Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31599 | Health Cure Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31600 | Lake Town Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31601 | Medilink Health Care Diagnostic Centre Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31602 | Speed Age Hospital | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 4; Same name + Kolkata + state only. Chittaranjan Avenue/700073 vs Lake Town/700089; addresses and pincodes conflict. Phone appears only on second. Consistent with separate branches or facilities; not shown duplicate. |
| 31603 | Baghajatin State General Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31604 | Good Hope Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31605 | National Neurosciences Centre Calcutta | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31606 | Calcutta Lions Netra Niketan (Unit Of Lions Club Of Calcutta Trust) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31607 | Medica Ent Institute (A Unit Of Medica Synergie Pvt Ltd) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31608 | Sankara Nethralaya | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31609 | Vision Care Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31610 | Amrapali Medical Center and Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31611 | Genesis Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31612 | P N Memorial Neuro Center and Research Institute Limited | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31613 | Ruby General Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31614 | Sewa Hospital and Research Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31615 | Vasan Eye Care Hospital | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 5; Same name + Kolkata + state only; one of three source records sharing this key. Nepal Bhattacharjee Street/700026 vs Rajdanga Main Road/700107; address, pincode, and phone differ. Consistent with separate branches/facilities. |
| 31616 | Apollo Gleneagles Hospitals | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31617 | AMRI Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31618 | Behala Balananda Brahmachari Hospital and Research Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31619 | AMRI Hospitals, Saltlake Annexe | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31620 | Divine Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31621 | Fortis Hospitals | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31622 | Rabindranath Tagore International Institute of Cardiac Sciences | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31623 | Desun Hospital And Heart Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31624 | Belle Vue Clinic | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 LIKELY_DUPLICATE; POSSIBLE; candidate 6; Same number + street name + pincode; punctuation differs and second address adds Formerly Loudon Street. Second phone list includes first number plus additional numbers; second has contact email and website. Strong likely duplicate, but address is not exactly equal, so not CONFIRMED. |
| 31625 | Priyamvada Birla Aravind Eye Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31626 | Nightangale Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31627 | BRWS Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31628 | The Calcutta Medical Research Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31629 | Columbia Asian Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31630 | Woodlands Multispeciality Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31631 | GD Hospital and Diabetes Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31632 | Fortis Hospital and Kidney Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31633 | Peerless Hospital and B.K.Roy Research Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31634 | All Asia Medical Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31635 | AMRI Hospitals, Saltlake Annexe | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 CONFIRMED_DUPLICATE; EXACT; candidate 7; Exact case-insensitive match on name + full address + state. Other fields differ: contact phone lists, pincode 700098 vs 700091, website; shared phone numbers and contact email. Both source IDs are separate listings; importer exact-duplicate check would skip the second. |
| 31636 | Sunflower Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31637 | CGHS Dispensary, | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31638 | CGHS Dispensary, Lake Area | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31639 | CGHS Dispensary, Dover Lane | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31640 | CGHS Dispensary, Narkeldanga | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31641 | CGHS Dispensary, Shyambazar | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31642 | CGHS Dispensary, Regent Estate | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31643 | CGHS Dispensary, Bhownipur-Kalighat | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31644 | CGHS Dispensary, Bidhan Sarani | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31645 | CGHS Dispensary, Mint Colony | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31646 | CGHS Dispensary, B.B.D.Bag | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31647 | CGHS Dispensary, Santragachi | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31648 | CGHS Dispensary, Salt-Lake (AF) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31649 | CGHS Dispensary | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31650 | CGHS Dispensary, Lake-Town | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31651 | CGHS Dispensary, Tollygunge | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31652 | CGHS Dispensary, Salt-Lake (EB) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31653 | CGHS Dispensary, Kudghat | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31654 | Polyclinic, Salt-Lake | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31655 | Chowdhary Clinic and Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31656 | Dr Pinaki Ranjan Ray Eye Foundation | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31657 | Dristi Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31658 | Life Line Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31659 | Mahananda Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31660 | North Bengal Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31661 | Square Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31662 | Susama Tripathy Memorial Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31663 | Thakur Sitaram Seva Kendra | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31664 | Usha Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31665 | Bkg Malda Eye Hospital | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31666 | Dishari Health Point Pvt Ltd | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31667 | Malda Medical Centre | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31668 | Matri Mangal Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31669 | Sheshraj Medicare | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31670 | Dolphin Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31671 | Kaliachak Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31672 | Mmri Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31673 | Jeevan Jyoti Nursing Home (Ganga) | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31674 | Sandhya Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31675 | The Punarbhaba Nursing Home | Malda | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31676 | Green View Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31677 | Popular Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31678 | Sunayan Eyecare and Research Center | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31679 | Idan Nursing Home And Diagnostic Centre | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31680 | Ma Sarada Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31681 | Mother Teresa Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31682 | Ramkrishna Arogya Niketan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31683 | Vivekananda Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31684 | Idan Nursing Home and Diagnostic Center | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31685 | Jeevandeep Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31686 | M/S Bimala Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31687 | Ma Durga Seva Sadan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31688 | New Ma Sarada Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31689 | Subha Laxmi Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31690 | Anindita Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31691 | M/S Jenesis Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31692 | Nilima Seva Sadan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31693 | Aalor Disha | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31694 | Charu Chandra Sevasan (P) Ltd. , | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31695 | Life Link Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31696 | Sevayatan Clinic Maternity and Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31697 | Urmila Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31698 | Uttaran Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31699 | Egra Sriguru Nuring Home Cum Maternity | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31700 | Life Line Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31701 | Prafulla Medical and Research Center Pvt Ltd | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31702 | Relife Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31703 | Suniti Seva Sadan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31704 | Jeeban Deep Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31705 | Ambika Seba Sadan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31706 | L.B.G Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31707 | Shree Maa Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31708 | Victoria Hospital | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31709 | Digha Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31710 | Mediland Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31711 | Sab Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31712 | Ashirbad Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31713 | Binodini Matri Seva Sadan Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31714 | Maity Nursing Home (Purbmedinipur) | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31715 | Al - Amin Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31716 | Bargabhima Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31717 | Genesis Health Point | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31718 | Maa Sarada Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31719 | Mamata Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31720 | Mas Clinic And Hospital | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31721 | Matangini Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31722 | Minimal Access Surgery Clinic Pvt Ltd | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31723 | Minimal Access Surgery Clinic Pvt. Ltd. (Only Kolkata Police) | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31724 | Monideepa Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31725 | New Sarodamoyee Maternity And Sishu Niketan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31726 | New Vivekananda Nurshinhg Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31727 | Paradise Diagnostic Centre And Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31729 | Relief Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31730 | Sabitri Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31731 | Seva Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31732 | Sunayan Eye Care | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31733 | Swarupananda Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31734 | Medicure Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31735 | Ramananda Seva Sadan and Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31736 | Dr. B.C. Roy Hospital | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31737 | Dr.Bidhan Chandra Roy Hospital | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31738 | Netra Niramay Niketan Vivekananda Mission Asram | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31739 | Vivekananda Mission Assaram Netra Niramoy | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31740 | Haldia Seva Sadan | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31741 | Chandipur Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31742 | Jankalyan Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31743 | Mother Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31744 | New Life Line Nursing Home | Medinipur East | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31745 | Central Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31746 | Happy Health Home Nursing Home Cum Maternity | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31748 | Kaushallya Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31749 | Mahamaya Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31750 | Midnapore Nursing Home Pvt. Ltd. | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31751 | N K Chatterjee Memorial Maternity Cum Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31752 | Quality Health Care Centre | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31753 | Raj Nursing Home and Infertility Center Pvt Ltd | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31754 | Rash Behari Metenity Cum Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31755 | Samanta Eye Care | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31756 | Spandan Diagnostic Centre | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31757 | Tamralipta Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31758 | Centre For Advancement Of Higher Education,Vidyasagar Institute Of Health | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31759 | Chakraborty Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31760 | Vidyasagar Institute Of Health | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31761 | Life Line Nursing Home and Diagnostic | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31762 | Ramkrishna Sevasadan | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31763 | Sai Durga Maternity Cum Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31764 | Sri Durga Maternity Cum Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31765 | Bhangagarh Maternity Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31766 | Satyam Shivamnursing Home and Diagnostic Centre | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31767 | Salua Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31768 | Divine Health Point | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31769 | Ganga Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31770 | Barik Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31771 | Gandhi Mission Trust L.C.Dani Eye Hospital | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31772 | Bimol Sisu Sadan | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31773 | Dreamland Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31774 | Jeevan Deep Nursing Home - Ghatal | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31775 | Lion Eye Hospital | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31776 | Maity Nursing Home (Ghatal) | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31777 | Sanjiban Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31778 | Shilabati Hospital Pvt Ltd | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31779 | Subh Lakaxmi N Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31780 | Bimal Arogya Niketan | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31781 | Bimal Arogya Niketan Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31782 | Kharagpur Sathi Health Care For Aged | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31783 | Mercy Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31784 | Raj Nursing Home and Infertility Centre Pvt.Ltd. | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31785 | Sanjeevani Hill Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31786 | Amiyaa Maternity Cum Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31787 | Life Care Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31788 | Shree Maa Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31789 | Spandan Diagnostic and Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31790 | Sanjeban Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31791 | Astha Nursing Home | Medinipur West | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31792 | Care Land Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31793 | District Hospital | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31794 | Gitaram Hospital Pvt Ltd | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31795 | Kabita Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31796 | Laldighi Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31797 | Lildighi Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31798 | Murshidabad Nursing Home and Diagnostic Center Pvt Ltd | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31799 | Rabindra Nath Thakur Diagnostic And Medical Care Centre | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31800 | Susrut Eye Foundation and Research Centre - Berhampore | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31801 | Micro Surgery Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31802 | Jeevan Deep Hospital | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31803 | Lila Sebayan Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31804 | New Dolphin Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31806 | Sabnam Clinic | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31807 | Amtala Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31808 | Payel Health Care And Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31809 | Al- Ameen Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31810 | Asia Healthcare Development Pvt Ltd | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31811 | Rainbow Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31812 | M/S. Shyama Seva Sadan Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31813 | Parkland Maternity And Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31814 | Sathi Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31815 | Bpl and General Nursing Home | Murshidabad | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31816 | Anjali Aragya Niketan - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31817 | Aroggyam Nursing Home - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31818 | Central Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31819 | Kalyani Eye Care And Laser Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31820 | Kaya Kalpa Sadan | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31821 | Krishnagar Lions Club | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31822 | Mary Immaculate Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31823 | Nadia Maternity and Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31824 | New Mahendra Maternity and Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31825 | Oriental Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31826 | Prantik Nursing Home And Quest Laproscopy and | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31827 | Santi Laparoscopy and Fertility Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31828 | Ruby Star Susrusa Hospital and Medical Institute Pvt.Ltd | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31829 | Astha Lifecare and Diagnostic Pvt Ltd - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31830 | Kabiruddin Smrity Maternity and Nursing Home - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31831 | New Jibondeep Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31832 | National Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31833 | Ramel Health Destination (A Unit Of Ramel Pharma Ltd) | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31834 | Nazirpur Dr. B.R. Ambedkar Eye and General Health Relief Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31835 | Anju Eye Nursing Home - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31836 | Bhabani Nursing Home and Diagnostic Clinic | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31837 | Central Nursing Home | Nadia | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 8; Same name + Nadia + state only. Krishnanagar/741101 vs Ranaghat/741201 and different roads; address, pincode, locality, and phone differ. Conflicting evidence supports separate facilities; branch/chain not excluded. |
| 31838 | Life Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31839 | Netrajyoti Eye Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31840 | Ranaghat Lions Eye Care Center - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31841 | St. John Ambulance Association | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31842 | Swasti Medical Care and Lap Unit | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31843 | Pragati Netralay - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31844 | Gandhi Memorial Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31845 | Apollo Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31846 | Astha Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31847 | Carnival Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31848 | Elite Eyecare and Microsurgery Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31849 | Kalyani Advanced Medical Care Institute | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31850 | Majumdar Millenium Nursing Home And Reliable Diagnostic Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31851 | Majumder Millennium Nursing Home And Reliable Diagnostic Centre Pvt Ltd | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31852 | Mediview Clinics and Hospitex | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31853 | Multi Care Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31854 | S N R Carnival Hospital | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31855 | The Cure Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31856 | The Happy Soni Clinic - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31857 | Welcare Clinic - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31858 | Payradanga Eye Care Center - Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31859 | Subodh Chandra Hansda Memorial Hospital -Rsby | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31860 | Sunview Maternity and Nursing Home | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31861 | Sri Guru Sangha Chikitsalaya | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31862 | Fulia Eye Care | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31863 | Astha Lifecare and Diagnostic Pvt. Ltd. | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31864 | Sanjibani Nursing Home and Diagnostic Centre | Nadia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31865 | Dafodil Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31866 | Udichi Ent and Head Neck Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31867 | Bindubasini Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31868 | Birati Nursing Home Pvt. Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31869 | M/S Asmii Eye Foundation | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31870 | Aditya Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31871 | Jyotishman Multi Disciplinary Hospital Pvt Ltd | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31872 | Midland Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31873 | Orbis Eye and Dental Day Care Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31874 | Sahid Khudiram Bose Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31875 | Zenith Super Specialist Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31876 | Avenue Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31877 | Bliss N.H. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31878 | Jeeva Nursing Home Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31879 | Lilabati General Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31880 | New Life Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31881 | New Town Nursing Home And Diagnostic Co (P) Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31882 | Newlife Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31883 | Physio - Rehab Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31884 | Renaissance Hospital Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31885 | Sukalyan Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31886 | Swasti Eye and Superspeciality Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31887 | Uma Medical Related Institute (P) Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31888 | Vip Apex Medical Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31889 | Amader Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31890 | Iis Multi Speciality Clinic (Gpt Healthcare Pvt Ltd) | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31891 | Inst Of Reproductive Medicine, | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31892 | Salt Lake City Medical CentreandResearch Insititute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31893 | Sanjeevani Health and Lifestyle Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31894 | Seba Co-Operative Health Society Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31895 | Shishu Sanjivan (P) Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31896 | The Apollo Clinic | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 9; Same name + Kolkata + state only. Shakespeare Sarani/Theatre Road/700017 vs Salt Lake City Centre/700064; address and pincode conflict. No phone. Consistent with separate branches, but external identity is not verified. |
| 31897 | Vasan Eye Care Hospital | Kolkata | SKIPPED_DUPLICATE | Phase 10E.4 DISTINCT_FACILITIES; POSSIBLE; candidate 10; Same name + Kolkata + state only; one of three source records sharing this key. Nepal Bhattacharjee Street/700026 no phone vs Andromeda Salt Lake/700064 with phone; address, pincode, and phone conflict. Supports separate branches/facilities, not duplicate. |
| 31898 | Nayandeep Eye Care Centre Eye Clinic and Microsurgery | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31899 | Phoenix Hospital And Diagnostic Centre Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31900 | Anandalok Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31901 | Bidhannagar Municipality | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31902 | Rotary Narayana Nethralaya | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31903 | Salt Lake Eye Foundation | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31904 | Susruta Clinic and Research Institute For Advance | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31905 | Calcutta Heart Clinic and Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31906 | Subodh Mitra Cancer Hospital And Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31907 | Susrut Eye Foundation And Research Centre | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31908 | Netaji Sebayan Hospital | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31909 | Vijoy Optic and Polyclinic | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31910 | Anupama Eye Care | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31911 | Eye Care | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31912 | Panihati State General Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31913 | Restroative Clinic Pvt.Ltd. | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31914 | Argus Eye Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31915 | Department Of Oral and Maxillofacial Surgery | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31916 | Dr. B. N. Basu Mahakuma Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31917 | Green View Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31918 | Vasan Eye Care Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31919 | Dewan Medicare | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31920 | Sankara Jyoti Eye Institute | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31921 | Jibandeep Specialist Clinic And Day Care Centre | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31922 | Punarjyoti Eye Care | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31923 | Disha Eye Hospital And Resarch Centre Private Ltd | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31924 | Neha Eye Centre Private Limited | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31925 | New Panacea Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31926 | Eyeland Microsurgery Centre | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31927 | Panacea Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31928 | Sarada Seva Sadan | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31929 | Barrackpore Medicare And Recovery Centre Ltd | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31930 | Dr. B.C Roy General Hospital and Maternity Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31931 | Mother Teresa (Memorial) Care Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31932 | New Barrackpur N.H. | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31933 | Sraboni Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31934 | Aditya Medical Park (A Unit Of Aditya Health Research Foundation Pvt. Ltd.) - Barsat | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31935 | Dr. Ghoshs Clinic and Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31936 | Eco Hospital And Diagnostics | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31937 | Megacity Nursing Home Pvt Ltd | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31938 | New Sevayan Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31939 | Renuka Eye Institute | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31940 | Calcutta Institute Of Maxill Ofacial Surgery and R | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31941 | Care And Cure Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31942 | Dr Sarkar Day Eye Care | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31943 | Jubilant Kalpataru Hospital / Kalpataru Arogya Niketan, | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31944 | Wafa Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31945 | Fair Health Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31946 | Netaji Subhas Chandra Bose Specialised Hospital and Research Centre | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31947 | Spectra Eye Foundation Pvt. Ltd. | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31948 | Mother Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31949 | Bhattacharya Orthopedics and Related Research Center Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31950 | Kolkata Nursing Home | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31951 | Little Hut Nirikshan Kendra | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31952 | Netram | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31953 | Tata Medical Center | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31954 | Charnock Hospital Pvt Ltd | Kolkata | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31955 | Revive Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31956 | Noor Eye Care | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31957 | Shyamnagar Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31958 | Namita Maternity and Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31959 | Night Angel Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31960 | Green View Clinic And Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31961 | Malancha Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31962 | Naihati Health Care Institute | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31963 | Naihati Municipality Maternity Hospital | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31964 | Netraalok - Naihati | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31965 | Garifa Sanjeevani Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31966 | Nirupama Seva Sadan - Naihati | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31967 | Happy Life Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31968 | Blue Print Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31969 | Prajnanananda Saraswati Seba Sadan | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31970 | Bongaon New Life N.H. | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31971 | Dreamland Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31972 | Punam Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31973 | Bongaon Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31974 | Dattapukur Sebasadan and Metarnity Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31975 | Gobardanga City Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31976 | Nirama Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31977 | Santiniketan Nursing Home and Polyclinic | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31978 | Saptarshi Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31979 | Habra Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31980 | Tapoban Nursing Hoome | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31981 | Bashirhat Nursihg Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31982 | Basirhat Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31983 | Swarnakamal Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31984 | Prantik Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31985 | Hasnabad Matrisadan Nursing Home | North 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31986 | Deben Mahato Sadar Hospital | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31987 | Rameshwarlall Singhania Seva Pratisthan | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31988 | Rotary Club Of Purulia Service Centre | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31989 | Roys Maternity and Nursing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31990 | Sanjeevani Nursing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31991 | Dipti Eye Care and General Nursing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31992 | Maa Kalyani Nursiing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31993 | Kalyan Swasthya Seva Sadan | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31994 | Laxminarayan Arogya Niketan and Nursing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31995 | Swarupananda Seva Sadan and Nurshing Home | Purulia | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31996 | Basanti Devi Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31997 | Care Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31998 | Garia Eye Clinic and Micro Surgery Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 31999 | Hindustan Health Point Pvt Ltd | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32000 | Namita Biswas Memorial Eye Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32001 | Remedy Hospital (Unit Of Remedy Medical Services Pvt Ltd) | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32002 | Vidyasagar Nursing and Maternity Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32003 | Welkin Medicare Pvt Ltd | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32004 | Life Line Medical Research Institute | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32005 | Bharat Sevashram Sangha Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32006 | Gay-Land Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32007 | Kasturi Medical Research Centre P Ltd | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32008 | Kasturi Medical Research Centre Pvt Ltd | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32009 | Npc Eye Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32010 | Searight Hospital and Welfare Society | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32011 | Arati Nursing Home and Diagnostic Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32012 | Cure Clinic Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32013 | Gulabi Raj Shyamlal Memorial Rotary Eye Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32014 | Samrat Nursing Home and Diagnostic Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32015 | Sevatirtham Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32016 | Antara Psychiatric Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32017 | Spandan Medicare | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32018 | Temple Polyclinic Private Limited | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32019 | Kalpana Maternity and Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32020 | Satyarani Memorial Nursing Home And Diagnostic Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32021 | Sri Bishnu Medical Hallcare | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32022 | Sushila Clinic | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32023 | Sree Ramkrishna Charitable Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32024 | Deepanjan Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32025 | Dr Sima Mondal (Seetanath Clinic) | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32026 | Chikitsha Maternity and Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32027 | Dr Das Nursing Home and Diagnostic Center | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32028 | Dr. Baidya`S Nursing Home, | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32029 | Dr. Das' Nursing Home and Diagnostic Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32030 | Dr. Das Nursing Home and Diagnostic Centre Pvt. Ltd | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32031 | Maa Karunamayee Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32032 | Samrat Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32033 | The Seba Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32034 | Dakshinanchal Swasthya Sadan | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32035 | Matri Bhavan Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32036 | Sankar Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32037 | Satyajit Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32038 | Spandan Matrnity and Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32039 | Kakdwip Maternity and Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32040 | Sarada M.M.S.K. Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32041 | Maa Durga Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32042 | Greenland Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32043 | Dakshin Barasat Eye Hospitex And Micro Surgery Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32044 | Banani Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32045 | Suraksha Nursing Home And Diagnostic Centre | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32046 | The Amtala Nursing Home | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32047 | Maa Anowara General Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |
| 32048 | Second Sight Southend Eye Hospital | South 24 Parganas | PROPOSED_ELIGIBLE_NOT_IMPORTED | Final real-MySQL dry-run marked ELIGIBLE; actual import stopped because Phase 10E.4 cannot all be represented. |

## Appendix B — Final-dry-run raw proposed eligible source IDs (not inserted)

30884, 30885, 30886, 30887, 30888, 30889, 30890, 30891, 30892, 30893, 30894, 30895, 30896, 30897, 30898, 30899, 30900, 30901, 30902, 30903, 30904, 30905, 30906, 30907, 30908, 30909, 30910, 30911, 30912, 30913, 30914, 30915, 30916, 30917, 30918, 30919, 30920, 30921, 30922, 30923, 30924, 30925, 30926, 30927, 30928, 30929, 30930, 30931, 30932, 30933, 30934, 30935, 30936, 30938, 30939, 30940, 30941, 30942, 30943, 30944, 30945, 30946, 30947, 30948, 30949, 30950, 30951, 30952, 30953, 30954, 30955, 30956, 30957, 30958, 30959, 30960, 30961, 30962, 30963, 30964, 30965, 30966, 30967, 30968, 30969, 30970, 30971, 30972, 30973, 30974, 30975, 30976, 30977, 30978, 30979, 30980, 30981, 30982, 30983, 30984, 30985, 30986, 30987, 30988, 30989, 30990, 30991, 30992, 30993, 30994, 30995, 30996, 30997, 30998, 30999, 31000, 31001, 31002, 31003, 31004, 31005, 31006, 31007, 31008, 31009, 31010, 31011, 31012, 31013, 31014, 31015, 31016, 31017, 31018, 31019, 31020, 31022, 31023, 31024, 31026, 31027, 31028, 31030, 31031, 31032, 31033, 31034, 31035, 31036, 31037, 31038, 31039, 31040, 31041, 31042, 31043, 31044, 31045, 31046, 31047, 31048, 31049, 31050, 31051, 31052, 31053, 31054, 31055, 31056, 31057, 31058, 31059, 31060, 31061, 31062, 31063, 31064, 31065, 31066, 31067, 31068, 31069, 31070, 31071, 31072, 31073, 31074, 31075, 31076, 31077, 31078, 31079, 31080, 31081, 31082, 31083, 31084, 31085, 31086, 31087, 31089, 31090, 31091, 31092, 31093, 31094, 31095, 31096, 31097, 31098, 31099, 31100, 31101, 31102, 31103, 31104, 31105, 31106, 31107, 31108, 31109, 31110, 31111, 31112, 31113, 31114, 31115, 31116, 31117, 31118, 31119, 31120, 31121, 31122, 31123, 31124, 31125, 31126, 31127, 31128, 31129, 31130, 31131, 31132, 31133, 31134, 31135, 31136, 31137, 31138, 31139, 31140, 31141, 31142, 31143, 31144, 31145, 31146, 31147, 31148, 31149, 31150, 31151, 31152, 31153, 31154, 31155, 31156, 31157, 31158, 31159, 31160, 31161, 31162, 31163, 31164, 31165, 31166, 31167, 31168, 31169, 31170, 31171, 31172, 31173, 31174, 31175, 31176, 31177, 31178, 31179, 31180, 31181, 31182, 31183, 31184, 31185, 31186, 31187, 31188, 31189, 31190, 31191, 31192, 31193, 31194, 31195, 31196, 31197, 31198, 31199, 31200, 31201, 31202, 31203, 31204, 31205, 31206, 31207, 31208, 31209, 31210, 31211, 31212, 31213, 31214, 31215, 31216, 31217, 31218, 31219, 31220, 31221, 31222, 31223, 31224, 31225, 31226, 31227, 31228, 31229, 31230, 31231, 31232, 31233, 31234, 31235, 31236, 31237, 31238, 31239, 31240, 31241, 31242, 31243, 31244, 31245, 31246, 31247, 31248, 31249, 31250, 31251, 31252, 31253, 31254, 31255, 31256, 31257, 31258, 31259, 31260, 31261, 31262, 31263, 31264, 31265, 31266, 31267, 31268, 31269, 31270, 31271, 31272, 31273, 31274, 31275, 31276, 31277, 31278, 31279, 31280, 31281, 31282, 31283, 31284, 31285, 31286, 31287, 31288, 31289, 31290, 31291, 31292, 31293, 31294, 31295, 31296, 31297, 31298, 31299, 31300, 31301, 31302, 31303, 31304, 31305, 31306, 31307, 31308, 31309, 31310, 31311, 31312, 31313, 31314, 31315, 31316, 31317, 31318, 31319, 31320, 31321, 31322, 31323, 31324, 31325, 31326, 31327, 31328, 31329, 31330, 31331, 31332, 31333, 31334, 31335, 31336, 31337, 31338, 31339, 31340, 31341, 31342, 31343, 31344, 31345, 31346, 31347, 31348, 31349, 31350, 31352, 31353, 31354, 31355, 31356, 31357, 31358, 31360, 31361, 31362, 31363, 31364, 31365, 31366, 31367, 31368, 31369, 31370, 31371, 31372, 31373, 31374, 31375, 31376, 31377, 31378, 31379, 31380, 31381, 31382, 31383, 31384, 31385, 31386, 31387, 31388, 31389, 31390, 31391, 31392, 31393, 31394, 31395, 31396, 31397, 31398, 31399, 31400, 31401, 31402, 31403, 31404, 31405, 31406, 31407, 31408, 31409, 31410, 31411, 31412, 31413, 31414, 31415, 31416, 31417, 31418, 31419, 31420, 31421, 31422, 31423, 31424, 31425, 31426, 31427, 31428, 31429, 31430, 31431, 31432, 31433, 31434, 31435, 31436, 31437, 31438, 31439, 31440, 31441, 31442, 31443, 31444, 31445, 31446, 31447, 31448, 31449, 31450, 31451, 31452, 31453, 31454, 31455, 31456, 31457, 31458, 31459, 31460, 31461, 31462, 31463, 31464, 31465, 31466, 31467, 31468, 31469, 31470, 31471, 31472, 31473, 31474, 31475, 31476, 31477, 31478, 31479, 31480, 31481, 31482, 31483, 31484, 31485, 31486, 31487, 31488, 31489, 31490, 31491, 31492, 31493, 31494, 31495, 31496, 31497, 31498, 31499, 31500, 31501, 31502, 31503, 31504, 31505, 31506, 31507, 31508, 31509, 31510, 31511, 31512, 31513, 31514, 31515, 31516, 31517, 31518, 31519, 31520, 31521, 31522, 31523, 31524, 31525, 31526, 31527, 31528, 31529, 31530, 31531, 31532, 31533, 31534, 31535, 31536, 31537, 31538, 31539, 31540, 31541, 31542, 31543, 31544, 31545, 31546, 31547, 31548, 31549, 31550, 31551, 31552, 31553, 31554, 31555, 31556, 31557, 31558, 31559, 31560, 31561, 31562, 31563, 31564, 31565, 31566, 31567, 31568, 31569, 31570, 31571, 31572, 31573, 31574, 31575, 31576, 31577, 31578, 31579, 31580, 31581, 31582, 31583, 31584, 31585, 31586, 31587, 31588, 31589, 31590, 31591, 31592, 31593, 31594, 31595, 31596, 31597, 31598, 31599, 31600, 31601, 31603, 31604, 31605, 31606, 31607, 31608, 31609, 31610, 31611, 31612, 31613, 31614, 31616, 31617, 31618, 31619, 31620, 31621, 31622, 31623, 31625, 31626, 31627, 31628, 31629, 31630, 31631, 31632, 31633, 31634, 31636, 31637, 31638, 31639, 31640, 31641, 31642, 31643, 31644, 31645, 31646, 31647, 31648, 31649, 31650, 31651, 31652, 31653, 31654, 31655, 31656, 31657, 31658, 31659, 31660, 31661, 31662, 31663, 31664, 31665, 31666, 31667, 31668, 31669, 31670, 31671, 31672, 31673, 31674, 31675, 31676, 31677, 31678, 31679, 31680, 31681, 31682, 31683, 31684, 31685, 31686, 31687, 31688, 31689, 31690, 31691, 31692, 31693, 31694, 31695, 31696, 31697, 31698, 31699, 31700, 31701, 31702, 31703, 31704, 31705, 31706, 31707, 31708, 31709, 31710, 31711, 31712, 31713, 31714, 31715, 31716, 31717, 31718, 31719, 31720, 31721, 31722, 31723, 31724, 31725, 31726, 31727, 31729, 31730, 31731, 31732, 31733, 31734, 31735, 31736, 31737, 31738, 31739, 31740, 31741, 31742, 31743, 31744, 31745, 31746, 31748, 31749, 31750, 31751, 31752, 31753, 31754, 31755, 31756, 31757, 31758, 31759, 31760, 31761, 31762, 31763, 31764, 31765, 31766, 31767, 31768, 31769, 31770, 31771, 31772, 31773, 31774, 31775, 31776, 31777, 31778, 31779, 31780, 31781, 31782, 31783, 31784, 31785, 31786, 31787, 31788, 31789, 31790, 31791, 31792, 31793, 31794, 31795, 31796, 31797, 31798, 31799, 31800, 31801, 31802, 31803, 31804, 31806, 31807, 31808, 31809, 31810, 31811, 31812, 31813, 31814, 31815, 31816, 31817, 31818, 31819, 31820, 31821, 31822, 31823, 31824, 31825, 31826, 31827, 31828, 31829, 31830, 31831, 31832, 31833, 31834, 31835, 31836, 31838, 31839, 31840, 31841, 31842, 31843, 31844, 31845, 31846, 31847, 31848, 31849, 31850, 31851, 31852, 31853, 31854, 31855, 31856, 31857, 31858, 31859, 31860, 31861, 31862, 31863, 31864, 31865, 31866, 31867, 31868, 31869, 31870, 31871, 31872, 31873, 31874, 31875, 31876, 31877, 31878, 31879, 31880, 31881, 31882, 31883, 31884, 31885, 31886, 31887, 31888, 31889, 31890, 31891, 31892, 31893, 31894, 31895, 31898, 31899, 31900, 31901, 31902, 31903, 31904, 31905, 31906, 31907, 31908, 31909, 31910, 31911, 31912, 31913, 31914, 31915, 31916, 31917, 31918, 31919, 31920, 31921, 31922, 31923, 31924, 31925, 31926, 31927, 31928, 31929, 31930, 31931, 31932, 31933, 31934, 31935, 31936, 31937, 31938, 31939, 31940, 31941, 31942, 31943, 31944, 31945, 31946, 31947, 31948, 31949, 31950, 31951, 31952, 31953, 31954, 31955, 31956, 31957, 31958, 31959, 31960, 31961, 31962, 31963, 31964, 31965, 31966, 31967, 31968, 31969, 31970, 31971, 31972, 31973, 31974, 31975, 31976, 31977, 31978, 31979, 31980, 31981, 31982, 31983, 31984, 31985, 31986, 31987, 31988, 31989, 31990, 31991, 31992, 31993, 31994, 31995, 31996, 31997, 31998, 31999, 32000, 32001, 32002, 32003, 32004, 32005, 32006, 32007, 32008, 32009, 32010, 32011, 32012, 32013, 32014, 32015, 32016, 32017, 32018, 32019, 32020, 32021, 32022, 32023, 32024, 32025, 32026, 32027, 32028, 32029, 32030, 32031, 32032, 32033, 32034, 32035, 32036, 32037, 32038, 32039, 32040, 32041, 32042, 32043, 32044, 32045, 32046, 32047, 32048

## Appendix C — District-wise final-dry-run proposed counts (none inserted)

| District | Total cleaned | Raw proposed eligible | Duplicate skipped | Actual inserted |
|---|---:|---:|---:|---:|
| 24 Pargs (N) | 2 | 2 | 0 | 0 |
| Bankura | 35 | 35 | 0 | 0 |
| Bardhaman | 116 | 113 | 3 | 0 |
| Birbhum | 31 | 31 | 0 | 0 |
| Cooch Behar | 13 | 13 | 0 | 0 |
| Darjeeling | 30 | 30 | 0 | 0 |
| Dinajpur Dakshin | 3 | 3 | 0 | 0 |
| Dinajpur Uttar | 6 | 6 | 0 | 0 |
| Hooghly | 74 | 74 | 0 | 0 |
| Howrah | 81 | 81 | 0 | 0 |
| Jalpaiguri | 13 | 13 | 0 | 0 |
| Kolkata | 413 | 407 | 6 | 0 |
| Malda | 21 | 21 | 0 | 0 |
| Medinipur East | 68 | 68 | 0 | 0 |
| Medinipur West | 46 | 46 | 0 | 0 |
| Murshidabad | 23 | 23 | 0 | 0 |
| Nadia | 49 | 48 | 1 | 0 |
| North 24 Parganas | 71 | 71 | 0 | 0 |
| Purulia | 10 | 10 | 0 | 0 |
| South 24 Parganas | 53 | 53 | 0 | 0 |

## Appendix D — Six manual-review hospital records excluded

| Source ID | Hospital name | Reason |
|---|---|---|
| 31029 | Durgapur Steel Plant Hospital | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |
| 31351 | Civil Hospital | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |
| 31359 | Netaji Eye Hospital | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |
| 31728 | Pranabananda Seva Sadan | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |
| 31747 | Indian Red Cross Society | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |
| 31805 | New Nightangle Nursing Home | Separate six-record manual-review CSV; importer reads only cleaned hospital CSV. Review reason: missing_address; missing_coordinates; missing_phone; missing_email |

## Appendix E — All 87 unverified blood-bank candidates excluded

| Source ID | Name | Reason |
|---|---|---|
| 1 | Institute of Blood Transfusion Medicine & Immuno Haematology (Central Blood Centre) - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 2 | SSKM Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 3 | Calcutta Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 4 | R.G. Kar Medical College & Hospital Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 5 | N.R.S. Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 6 | Calcutta National Medical College & Hospital Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 7 | Dr.B.C.Roy PGIPS Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| wbhealthresult.in (West Bengal Health Department) | ESI Hospital | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| wbhealthresult.in (West Bengal Health Department) | Chittaranjan National Cancer Institute Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 10 | Howrah Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 11 | Uluberia S.D. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 12 | M.R. Bangur Dist. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 13 | Canning S.D.Hospital Blood Centre- BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 14 | Metiabruz SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 15 | Baruipur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 16 | Diamond Harbour Govt. MCH Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 17 | Kakdwip S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 18 | Tamluk Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 19 | Haldia S.D. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 20 | Egra SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 21 | Panskura SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 22 | Contai S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 23 | Nandigram SSH Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 24 | Medinipur Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 25 | Kharagpur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 26 | Ghatal S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 27 | Debra SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 28 | Jhargram Dist. Hospital Blood Centre-BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 29 | Nayagram SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 30 | Gopiballavpur SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 31 | Bankura Sammilani Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 32 | Khatra S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 33 | Barjora SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 34 | Onda SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 35 | Chhatna SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 36 | Bishnupur Dist. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 37 | Purulia Dist. Hospital (Deben Mahato) Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 38 | Raghunathpur SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 39 | Chinsura (Imambara) Dist. Hospital (Hooghly Dist Hospital) Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 40 | Arambagh S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 41 | Chandannagar S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 42 | Serampore S.D.Hospital (Walsh) Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 43 | College of Medicine & Sagore Dutta Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 44 | Barasat Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 45 | Salt Lake S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 46 | Bongaon (Dr. J.R. Dhar) S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 47 | Barrackpore (Dr. B.N. Bose) S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 48 | Basirhat Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 49 | CoM & Jawaharlal Nehru Memorial (JNM) Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 50 | Gandhi Memorial Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 51 | Krishnanagar (Saktinagar) Nadia Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 52 | Ranaghat S.D. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 53 | Tehatta S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 54 | Nabadwip SGH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 55 | Burdwan Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 56 | Katwa S.D.Hospital (Hemraj) Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 57 | Kalna S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 58 | Durgapur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 59 | Asansol Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 60 | Suri Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 61 | Bolpur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 62 | Rampurhat Govt. MCH Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 63 | Murshidabad Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 64 | Jangipur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 65 | Kandi S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 66 | Lalbagh S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 67 | Domkal SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 68 | Sagardighi SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 69 | Malda Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 70 | Chanchal SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 71 | Balurghat Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 72 | Gangarampur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 73 | Raiganj Govt. Medical College & Hosital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 74 | Islampur S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 75 | Jalpaiguri Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 76 | Mal SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 77 | Coochbehar Dist. Hospital (MJN) Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 78 | Dinhata S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 79 | Mathabhanga S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 80 | Alipurduar Dist. Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 81 | Falakata SSH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 82 | Birpara SGH Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 83 | North Bengal Medical College & Hospital Blood Centre - BCSU | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 84 | Darjeeling Dist. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 85 | Kurseong S.D.Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 86 | Siliguri Dist. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |
| 87 | Kalimpong Dist. Hospital Blood Centre | Unverified blood-bank candidate; not permitted hospital source; not read by importer. |

## Final verification and stop

- **Final `bb_facility_directory` count:** **0**; before=0; inserted=0; no directory records.
- **Final `bb_hospitals` count:** 1; **final `bb_blood_banks` count:** 2; **final `bb_users` count:** 5; unchanged.
- Schema unchanged; source CSVs unchanged; Java unchanged; React unchanged.
- Phase 10E.3 remains **COMPLETED**; Phase 10E.4 remains **COMPLETED**.
- Phase 10E.5 stopped before actual import; no blood-bank import; no Phase 11; no automatic subsequent phase.
- No `CONFIRM_IMPORT`; no `POST /api/facilities/import/execute`.
- No `INSERT`, `UPDATE`, `DELETE`, `DROP`, `ALTER`, `TRUNCATE`, direct SQL write, migration, schema change, approval, merge, source deletion, or source modification.
- No database writes occurred; only this final report file was created.
- **STOP.** Await explicit human review and separately approved remediation. No import-related changes are made.

