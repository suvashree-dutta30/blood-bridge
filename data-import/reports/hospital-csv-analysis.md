# Hospital Directory CSV Analysis

## Source File
- **Path:** `data-import/original/hospital_directory.csv`
- **Full path:** `C:\Users\sanch\OneDrive\Documents\BloodBridge\data-import\original\hospital_directory.csv`
- **File size:** 10,341,256 bytes (~10.3 MB)

## 1. CSV Headers

The CSV contains 48 columns:

| # | Column Name |
|---|-------------|
| 1 | Sr_No |
| 2 | Location_Coordinates |
| 3 | Location |
| 4 | Hospital_Name |
| 5 | Hospital_Category |
| 6 | Hospital_Care_Type |
| 7 | Discipline_Systems_of_Medicine |
| 8 | Address_Original_First_Line |
| 9 | State |
| 10 | District |
| 11 | Subdistrict |
| 12 | Pincode |
| 13 | Telephone |
| 14 | Mobile_Number |
| 15 | Emergency_Num |
| 16 | Ambulance_Phone_No |
| 17 | Bloodbank_Phone_No |
| 18 | Foreign_pcare |
| 19 | Tollfree |
| 20 | Helpline |
| 21 | Hospital_Fax |
| 22 | Hospital_Primary_Email_Id |
| 23 | Hospital_Secondary_Email_Id |
| 24 | Website |
| 25 | Specialties |
| 26 | Facilities |
| 27 | Accreditation |
| 28 | Hospital_Regis_Number |
| 29 | Registeration_Number_Scan |
| 30 | Nodal_Person_Info |
| 31 | Nodal_Person_Tele |
| 32 | Nodal_Person_Email_Id |
| 33 | Town |
| 34 | Subtown |
| 35 | Village |
| 36 | Establised_Year |
| 37 | Ayush |
| 38 | Miscellaneous_Facilities |
| 39 | Number_Doctor |
| 40 | Num_Mediconsultant_or_Expert |
| 41 | Total_Num_Beds |
| 42 | Number_Private_Wards |
| 43 | Num_Bed_for_Eco_Weaker_Sec |
| 44 | Empanelment_or_Collaboration_with |
| 45 | Emergency_Services |
| 46 | Tariff_Range |
| 47 | State_ID |
| 48 | District_ID |

## 2. Total Number of Records

- **Total records:** 30,273 (excluding header row)

## 3. State Name Column

The column containing the state name is **`State`** (column index 9, 0-based index 8).

## 4. West Bengal Record Count

- **West Bengal records:** 1,164

## 5. Sample West Bengal Records (5)

| Sr_No | Hospital Name | State | District | Address | Coordinates | Phone |
|-------|---------------|-------|----------|---------|-------------|-------|
| 30884 | May Fair Hospital | West Bengal | Kolkata | No 34/1 A, Bt Road, Phool Bagan | (empty) | 0 |
| 30885 | New Saraju Nursing Home | West Bengal | Kolkata | No 46/1, Gbt Road | (empty) | 0 |
| 30886 | Eskag Sanjeevani | West Bengal | Kolkata | P-48, Khirod Vidya Vinod Avenue | (empty) | 0 |
| 30887 | Irimed Clinics License Astha Medical Services | West Bengal | Kolkata | P-48, Khirod Vidya Vinod Avenue (Girish Avenue) | (empty) | 0 |
| 30888 | Sanjeevani Hospital | West Bengal | Kolkata | P-48 Kshirod Vidyavinod Avenue Baghbazar Landmark Grish Mancha | (empty) | 0 |

## 6. Column Mappings

| Concept | Column Name | Index (0-based) | Notes |
|---------|-------------|-----------------|-------|
| Hospital name | `Hospital_Name` | 3 | |
| Address | `Address_Original_First_Line` | 7 | Primary address line |
| District | `District` | 9 | |
| Contact details | `Telephone` | 12 | Primary phone |
| Contact details | `Mobile_Number` | 13 | |
| Contact details | `Emergency_Num` | 14 | |
| Contact details | `Ambulance_Phone_No` | 15 | |
| Contact details | `Bloodbank_Phone_No` | 16 | |
| Contact details | `Hospital_Fax` | 21 | |
| Contact details | `Hospital_Primary_Email_Id` | 22 | |
| Contact details | `Hospital_Secondary_Email_Id` | 23 | |
| Contact details | `Tollfree` | 19 | |
| Contact details | `Helpline` | 20 | |
| Latitude/Longitude | `Location_Coordinates` | 1 | Format: `"lat, lng"` (e.g., `"11.6357989, 92.7120575"`) |

## Notes

- Some West Bengal records have empty `Location_Coordinates` and `Mobile_Number` values (shown as `0` or blank).
- State IDs and District IDs are present as separate columns (`State_ID`, `District_ID`).
- No records have been imported into MySQL; this is a read-only analysis.