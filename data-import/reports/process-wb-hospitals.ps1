#!/usr/bin/env pwsh
#
# Phase 10B - West Bengal Hospital Data Preparation
# Reads source CSV, filters West Bengal, cleans, classifies, deduplicates
# Output: cleaned CSV, review CSV
# Report is written separately as phase-10b-hospital-preparation-report.md
#

$ErrorActionPreference = "Stop"

$srcPath = "C:\Users\sanch\OneDrive\Documents\BloodBridge\data-import\original\hospital_directory.csv"
$cleanPath = "C:\Users\sanch\OneDrive\Documents\BloodBridge\data-import\processed\west-bengal-hospitals-cleaned.csv"
$reviewPath = "C:\Users\sanch\OneDrive\Documents\BloodBridge\data-import\rejected\west-bengal-hospitals-review.csv"

# Helper: trim and null-if-empty (treats "0" placeholder as null)
function Clean-Text {
    param([string]$v)
    if ($v -eq $null -or $v.Trim() -eq "" -or $v.Trim() -eq "0") { return $null }
    return $v.Trim()
}

# Helper: parse "lat, lng" from Location_Coordinates
function Parse-Coordinates {
    param([string]$coord)
    if ($null -eq $coord -or $coord.Trim() -eq "") { return $null }
    $c = $coord.Trim().Trim('"')
    $parts = $c.Split(",")
    if ($parts.Count -lt 2) { return $null }
    $latStr = $parts[0].Trim()
    $lngStr = $parts[1].Trim()
    if (-not ([double]::TryParse($latStr, [ref]$null))) { return $null }
    if (-not ([double]::TryParse($lngStr, [ref]$null))) { return $null }
    $latVal = [double]$latStr
    $lngVal = [double]$lngStr
    if ($latVal -lt -90 -or $latVal -gt 90) { return $null }
    if ($lngVal -lt -180 -or $lngVal -gt 180) { return $null }
    return @{ lat = $latVal; lng = $lngVal }
}

# Load CSV
Write-Output "Loading CSV: $srcPath"
$data = Import-Csv -Path $srcPath
$totalRecords = $data.Count
Write-Output "Total records in CSV: $totalRecords"

# Step 1: Filter West Bengal
$wbRecords = $data | Where-Object { $_.State -eq "West Bengal" }
$wbCount = $wbRecords.Count
Write-Output "West Bengal records: $wbCount"

# Step 2: Classify
$hospitalRecords = @()
$bloodBankRecords = @()
$uncertainRecords = @()

foreach ($r in $wbRecords) {
    $name = $_.Hospital_Name
    $category = $_.Hospital_Category
    $careType = $_.Hospital_Care_Type

    $isBloodBank = $false
    if ($name -match "\bblood\s*bank\b" -or $name -match "blood\s*centre" -or $name -match "blood\s*center") {
        $isBloodBank = $true
    }
    if ($category -eq "Blood Bank" -or $careType -eq "Blood Bank") {
        $isBloodBank = $true
    }

    if ($isBloodBank) {
        $bloodBankRecords += $r
    } else {
        $hospitalRecords += $r
    }
}

$hospitalCount = $hospitalRecords.Count
$bloodBankCount = $bloodBankRecords.Count
$uncertainCount = $uncertainRecords.Count

Write-Output "Hospital records: $hospitalCount"
Write-Output "Blood bank records: $bloodBankCount"
Write-Output "Uncertain records: $uncertainCount"

# Step 3: Clean hospital data
$cleanRecords = @()
$reviewRecords = @()
$missingName = 0
$missingAddress = 0
$missingCoord = 0
$invalidCoord = 0
$missingPhone = 0
$missingEmail = 0

foreach ($r in $wbRecords) {
    $reviewReasons = @()
    $isReview = $false

    $name = Clean-Text $r.Hospital_Name
    if ($null -eq $name) { $missingName++; $isReview = $true; $reviewReasons += "missing_name" }

    $address = Clean-Text $r.Address_Original_First_Line
    if ($null -eq $address) { $missingAddress++; $isReview = $true; $reviewReasons += "missing_address" }

    $city = Clean-Text $r.Town
    $district = Clean-Text $r.District
    $state = Clean-Text $r.State

    $coord = Parse-Coordinates $r.Location_Coordinates
    if ($null -eq $r.Location_Coordinates -or $r.Location_Coordinates.Trim() -eq "") {
        $missingCoord++
        $isReview = $true
        $reviewReasons += "missing_coordinates"
    } elseif ($null -eq $coord) {
        $invalidCoord++
        $isReview = $true
        $reviewReasons += "invalid_coordinates"
    }

    $phone = Clean-Text $r.Telephone
    if ($null -eq $phone) { $missingPhone++; $isReview = $true; $reviewReasons += "missing_phone" }

    $email = Clean-Text $r.Hospital_Primary_Email_Id
    if ($null -eq $email) { $missingEmail++; $isReview = $true; $reviewReasons += "missing_email" }

    $regNum = Clean-Text $r.Hospital_Regis_Number

    $bedsRaw = Clean-Text $r.Total_Num_Beds
    $beds = $null
    if ($null -ne $bedsRaw -and [int]::TryParse($bedsRaw, [ref]$null)) {
        $beds = [int]$bedsRaw
    }

    $estYear = Clean-Text $r.Establised_Year

    $record = @{
        facility_type = "HOSPITAL"
        name = $name
        address = $address
        city = $city
        district = $district
        state = $state
        latitude = if ($null -ne $coord) { $coord.lat } else { $null }
        longitude = if ($null -ne $coord) { $coord.lng } else { $null }
        contact_phone = $phone
        contact_email = $email
        data_source = "HOSPITAL_DIRECTORY_CSV"
        source_record_id = Clean-Text $r.Sr_No
        verification_status = "PENDING"
        registration_number = $regNum
        beds = $beds
        establishment_year = $estYear
        ownership_type = $null
        hospital_category = Clean-Text $r.Hospital_Category
        hospital_care_type = Clean-Text $r.Hospital_Care_Type
        discipline = Clean-Text $r.Discipline_Systems_of_Medicine
        subdistrict = Clean-Text $r.Subdistrict
        pincode = Clean-Text $r.Pincode
        town = Clean-Text $r.Town
        suburb = Clean-Text $r.Subtown
        village = Clean-Text $r.Village
    }

        # Classification: records with ONLY missing coordinates go to cleaned (with review flag).
    # Records missing name or address (critical fields) go to review.
    $criticalMissing = ($null -eq $name) -or ($null -eq $address)
    if ($criticalMissing) {
        $record.review_reason = $reviewReasons -join "; "
        $reviewRecords += $record
    } else {
        # Has name and address - suitable for import. May have missing coordinates but that's OK.
        if ($isReview) {
            $record.review_reason = $reviewReasons -join "; "
        }
        $cleanRecords += $record
    }
}

$cleanCount = $cleanRecords.Count
$reviewCount = $reviewRecords.Count

Write-Output "Clean records: $cleanCount"
Write-Output "Review records: $reviewCount"
Write-Output "Missing name: $missingName"
Write-Output "Missing address: $missingAddress"
Write-Output "Missing coordinates: $missingCoord"
Write-Output "Invalid coordinates: $invalidCoord"
Write-Output "Missing phone: $missingPhone"
Write-Output "Missing email: $missingEmail"

# Step 4: Duplicate detection
$dupBySource = @{}
$dupByNameAddr = @{}
$dupByNameCity = @{}

foreach ($r in $cleanRecords) {
    $srcKey = $r.data_source + "|" + $r.source_record_id
    if ($dupBySource.ContainsKey($srcKey)) {
        $dupBySource[$srcKey] += $r
    } else {
        $dupBySource[$srcKey] = @($r)
    }

    $nameKey = ($r.name + "|" + $r.address + "|" + $r.state).ToLower()
    if ($dupByNameAddr.ContainsKey($nameKey)) {
        $dupByNameAddr[$nameKey] += $r
    } else {
        $dupByNameAddr[$nameKey] = @($r)
    }

    $cityKey = ($r.name + "|" + $r.city + "|" + $r.state).ToLower()
    if ($dupByNameCity.ContainsKey($cityKey)) {
        $dupByNameCity[$cityKey] += $r
    } else {
        $dupByNameCity[$cityKey] = @($r)
    }
}

$dupSourceGroups = $dupBySource.Values | Where-Object { $_.Count -gt 1 }
$dupSourceCount = $dupSourceGroups.Count

$dupNameAddrGroups = $dupByNameAddr.Values | Where-Object { $_.Count -gt 1 }
$dupNameAddrCount = $dupNameAddrGroups.Count

$dupNameCityGroups = $dupByNameCity.Values | Where-Object { $_.Count -gt 1 }
$dupNameCityCount = $dupNameCityGroups.Count

Write-Output "Duplicate by source+record_id: $dupSourceCount"
Write-Output "Duplicate by name+address+state: $dupNameAddrCount"
Write-Output "Duplicate by name+city+state: $dupNameCityCount"

# District counts
$districtCounts = $cleanRecords | Group-Object district | Select-Object Name, Count | Sort-Object Count -Descending

# Step 5: Write output files

# Cleaned CSV
$cleanHeader = "facility_type,name,address,city,district,state,latitude,longitude,contact_phone,contact_email,data_source,source_record_id,verification_status,registration_number,beds,establishment_year,ownership_type,hospital_category,hospital_care_type,discipline,subdistrict,pincode,town,suburb,village"
$cleanLines = @($cleanHeader)
foreach ($r in $cleanRecords) {
    $csvName = if ($null -eq $r.name) { "" } else { ("""{0}""" -f ($r.name -replace '"', '""')) }
    $csvAddr = if ($null -eq $r.address) { "" } else { ("""{0}""" -f ($r.address -replace '"', '""')) }
    $csvCity = if ($null -eq $r.city) { "" } else { ("""{0}""" -f ($r.city -replace '"', '""')) }
    $csvDist = if ($null -eq $r.district) { "" } else { ("""{0}""" -f ($r.district -replace '"', '""')) }
    $csvState = if ($null -eq $r.state) { "" } else { ("""{0}""" -f ($r.state -replace '"', '""')) }
    $csvLat = if ($null -eq $r.latitude) { "" } else { $r.latitude.ToString() }
    $csvLng = if ($null -eq $r.longitude) { "" } else { $r.longitude.ToString() }
    $csvPhone = if ($null -eq $r.contact_phone) { "" } else { ("""{0}""" -f ($r.contact_phone -replace '"', '""')) }
    $csvEmail = if ($null -eq $r.contact_email) { "" } else { ("""{0}""" -f ($r.contact_email -replace '"', '""')) }
    $csvDataSrc = ("""{0}""" -f ($r.data_source -replace '"', '""'))
    $csvSrcId = ("""{0}""" -f ($r.source_record_id -replace '"', '""'))
    $csvVerStat = ("""{0}""" -f ($r.verification_status -replace '"', '""'))
    $csvRegNum = if ($null -eq $r.registration_number) { "" } else { ("""{0}""" -f ($r.registration_number -replace '"', '""')) }
    $csvBeds = if ($null -eq $r.beds) { "" } else { $r.beds.ToString() }
    $csvEstYear = if ($null -eq $r.establishment_year) { "" } else { ("""{0}""" -f ($r.establishment_year -replace '"', '""')) }
    $csvOwnType = if ($null -eq $r.ownership_type) { "" } else { ("""{0}""" -f ($r.ownership_type -replace '"', '""')) }
    $csvHospCat = if ($null -eq $r.hospital_category) { "" } else { ("""{0}""" -f ($r.hospital_category -replace '"', '""')) }
    $csvCareType = if ($null -eq $r.hospital_care_type) { "" } else { ("""{0}""" -f ($r.hospital_care_type -replace '"', '""')) }
    $csvDisc = if ($null -eq $r.discipline) { "" } else { ("""{0}""" -f ($r.discipline -replace '"', '""')) }
    $csvSubDist = if ($null -eq $r.subdistrict) { "" } else { ("""{0}""" -f ($r.subdistrict -replace '"', '""')) }
    $csvPin = if ($null -eq $r.pincode) { "" } else { ("""{0}""" -f ($r.pincode -replace '"', '""')) }
    $csvTown = if ($null -eq $r.town) { "" } else { ("""{0}""" -f ($r.town -replace '"', '""')) }
    $csvSuburb = if ($null -eq $r.suburb) { "" } else { ("""{0}""" -f ($r.suburb -replace '"', '""')) }
    $csvVillage = if ($null -eq $r.village) { "" } else { ("""{0}""" -f ($r.village -replace '"', '""')) }

    $line = @(
        $r.facility_type,
        $csvName,
        $csvAddr,
        $csvCity,
        $csvDist,
        $csvState,
        $csvLat,
        $csvLng,
        $csvPhone,
        $csvEmail,
        $csvDataSrc,
        $csvSrcId,
        $csvVerStat,
        $csvRegNum,
        $csvBeds,
        $csvEstYear,
        $csvOwnType,
        $csvHospCat,
        $csvCareType,
        $csvDisc,
        $csvSubDist,
        $csvPin,
        $csvTown,
        $csvSuburb,
        $csvVillage
    )
    $cleanLines += $line -join ","
}
$cleanLines | Out-File -FilePath $cleanPath -Encoding utf8

# Review CSV
$reviewHeader = "facility_type,name,address,city,district,state,latitude,longitude,contact_phone,contact_email,data_source,source_record_id,verification_status,registration_number,beds,establishment_year,ownership_type,hospital_category,hospital_care_type,discipline,subdistrict,pincode,town,suburb,village,review_reason"
$reviewLines = @($reviewHeader)
foreach ($r in $reviewRecords) {
    $csvName = if ($null -eq $r.name) { "" } else { ("""{0}""" -f ($r.name -replace '"', '""')) }
    $csvAddr = if ($null -eq $r.address) { "" } else { ("""{0}""" -f ($r.address -replace '"', '""')) }
    $csvCity = if ($null -eq $r.city) { "" } else { ("""{0}""" -f ($r.city -replace '"', '""')) }
    $csvDist = if ($null -eq $r.district) { "" } else { ("""{0}""" -f ($r.district -replace '"', '""')) }
    $csvState = if ($null -eq $r.state) { "" } else { ("""{0}""" -f ($r.state -replace '"', '""')) }
    $csvLat = if ($null -eq $r.latitude) { "" } else { $r.latitude.ToString() }
    $csvLng = if ($null -eq $r.longitude) { "" } else { $r.longitude.ToString() }
    $csvPhone = if ($null -eq $r.contact_phone) { "" } else { ("""{0}""" -f ($r.contact_phone -replace '"', '""')) }
    $csvEmail = if ($null -eq $r.contact_email) { "" } else { ("""{0}""" -f ($r.contact_email -replace '"', '""')) }
    $csvDataSrc = ("""{0}""" -f ($r.data_source -replace '"', '""'))
    $csvSrcId = ("""{0}""" -f ($r.source_record_id -replace '"', '""'))
    $csvVerStat = ("""{0}""" -f ($r.verification_status -replace '"', '""'))
    $csvRegNum = if ($null -eq $r.registration_number) { "" } else { ("""{0}""" -f ($r.registration_number -replace '"', '""')) }
    $csvBeds = if ($null -eq $r.beds) { "" } else { $r.beds.ToString() }
    $csvEstYear = if ($null -eq $r.establishment_year) { "" } else { ("""{0}""" -f ($r.establishment_year -replace '"', '""')) }
    $csvOwnType = if ($null -eq $r.ownership_type) { "" } else { ("""{0}""" -f ($r.ownership_type -replace '"', '""')) }
    $csvHospCat = if ($null -eq $r.hospital_category) { "" } else { ("""{0}""" -f ($r.hospital_category -replace '"', '""')) }
    $csvCareType = if ($null -eq $r.hospital_care_type) { "" } else { ("""{0}""" -f ($r.hospital_care_type -replace '"', '""')) }
    $csvDisc = if ($null -eq $r.discipline) { "" } else { ("""{0}""" -f ($r.discipline -replace '"', '""')) }
    $csvSubDist = if ($null -eq $r.subdistrict) { "" } else { ("""{0}""" -f ($r.subdistrict -replace '"', '""')) }
    $csvPin = if ($null -eq $r.pincode) { "" } else { ("""{0}""" -f ($r.pincode -replace '"', '""')) }
    $csvTown = if ($null -eq $r.town) { "" } else { ("""{0}""" -f ($r.town -replace '"', '""')) }
    $csvSuburb = if ($null -eq $r.suburb) { "" } else { ("""{0}""" -f ($r.suburb -replace '"', '""')) }
    $csvVillage = if ($null -eq $r.village) { "" } else { ("""{0}""" -f ($r.village -replace '"', '""')) }
    $csvReason = ("""{0}""" -f ($r.review_reason -replace '"', '""'))

    $line = @(
        $r.facility_type,
        $csvName,
        $csvAddr,
        $csvCity,
        $csvDist,
        $csvState,
        $csvLat,
        $csvLng,
        $csvPhone,
        $csvEmail,
        $csvDataSrc,
        $csvSrcId,
        $csvVerStat,
        $csvRegNum,
        $csvBeds,
        $csvEstYear,
        $csvOwnType,
        $csvHospCat,
        $csvCareType,
        $csvDisc,
        $csvSubDist,
        $csvPin,
        $csvTown,
        $csvSuburb,
        $csvVillage,
        $csvReason
    )
    $reviewLines += $line -join ","
}
$reviewLines | Out-File -FilePath $reviewPath -Encoding utf8

Write-Output ""
Write-Output "=============================================="
Write-Output "PHASE 10B PROCESSING COMPLETE"
Write-Output "=============================================="
Write-Output ("  Cleaned CSV: $cleanPath")
Write-Output ("  Review CSV:  $reviewPath")
Write-Output ("  Clean records: $cleanCount")
Write-Output ("  Review records: $reviewCount")