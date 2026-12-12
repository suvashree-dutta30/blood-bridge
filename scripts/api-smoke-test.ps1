# Live API smoke test against a running BloodBridge backend.
# Read-only: it never creates, updates or deletes records.
# Usage: .\scripts\api-smoke-test.ps1 -DemoPassword <demo account password>
# The password is never printed and is not stored by this script.
param(
    [Parameter(Mandatory = $true)][string]$DemoPassword,
    [string]$BaseUrl = 'http://localhost:8080'
)

$script:pass = 0
$script:fail = 0

function Call-Api {
    param([string]$Method, [string]$Path, [string]$Token, [int]$Expected)
    $headers = @{}
    if ($Token) { $headers['Authorization'] = "Bearer $Token" }
    $code = 0
    try {
        $response = Invoke-WebRequest -Method $Method -Uri "$BaseUrl$Path" -Headers $headers `
            -UseBasicParsing -TimeoutSec 15
        $code = [int]$response.StatusCode
    } catch {
        if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode.value__ }
    }
    $ok = ($code -eq $Expected)
    if ($ok) { $script:pass++ } else { $script:fail++ }
    $result = if ($ok) { 'PASS' } else { 'FAIL' }
    Write-Output ("{0,-6} {1,-48} expected {2,-3} actual {3,-3} {4}" -f $Method, $Path, $Expected, $code, $result)
}

function Get-Json {
    param([string]$Path, [string]$Token)
    $headers = @{}
    if ($Token) { $headers['Authorization'] = "Bearer $Token" }
    try {
        Invoke-RestMethod -Method Get -Uri "$BaseUrl$Path" -Headers $headers -TimeoutSec 15
    } catch { $null }
}

function Login {
    param([string]$Email)
    try {
        $body = @{ email = $Email; password = $DemoPassword } | ConvertTo-Json
        $response = Invoke-RestMethod -Method Post -Uri "$BaseUrl/api/auth/login" `
            -ContentType 'application/json' -Body $body -TimeoutSec 15
        return $response.accessToken
    } catch { return $null }
}

Write-Output "== Public endpoints =="
Call-Api GET '/api/health' $null 200
Call-Api GET '/api/hospitals?size=100' $null 200
Call-Api GET '/api/blood-banks?size=100' $null 200
Call-Api GET '/api/facilities?size=10' $null 200
Call-Api GET '/api/inventory/public-availability' $null 200
Call-Api GET '/api/auth/me' $null 401
Call-Api GET '/api/hospitals/me/requests' $null 401

Write-Output ''
Write-Output "== Directory / aggregate values =="
$hospitals = Get-Json '/api/hospitals?size=100'
$banks = Get-Json '/api/blood-banks?size=100'
$facilities = Get-Json '/api/facilities?size=10'
$availability = Get-Json '/api/inventory/public-availability'
Write-Output ("hospitals totalElements   : {0}" -f $(if ($null -ne $hospitals) { $hospitals.totalElements } else { 'UNAVAILABLE' }))
Write-Output ("blood banks totalElements : {0}" -f $(if ($null -ne $banks) { $banks.totalElements } else { 'UNAVAILABLE' }))
Write-Output ("facility directory total  : {0}" -f $(if ($null -ne $facilities) { $facilities.totalElements } else { 'UNAVAILABLE' }))
if ($null -ne $availability) {
    Write-Output ("public available units    : {0}" -f $availability.totalAvailableUnits)
    $groups = ($availability.byBloodGroup.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join ', '
    Write-Output ("public units by group     : {0}" -f $(if ($groups) { $groups } else { '(none recorded)' }))
} else {
    Write-Output "public available units    : UNAVAILABLE (endpoint not deployed in the running instance?)"
}

Write-Output ''
Write-Output "== Login (demo accounts; password not printed) =="
$admin = Login 'admin@bloodbridge.org'
$patient = Login 'patient@bloodbridge.org'
$hospital = Login 'hospital@bloodbridge.org'
$govbank = Login 'govbank@bloodbridge.org'
$privatebank = Login 'privatebank@bloodbridge.org'
foreach ($pair in @(
        @('admin@bloodbridge.org', $admin), @('patient@bloodbridge.org', $patient),
        @('hospital@bloodbridge.org', $hospital), @('govbank@bloodbridge.org', $govbank),
        @('privatebank@bloodbridge.org', $privatebank))) {
    $ok = [bool]$pair[1]
    if ($ok) { $script:pass++ } else { $script:fail++ }
    Write-Output ("POST   /api/auth/login ({0}) {1}" -f $pair[0], $(if ($ok) { 'PASS' } else { 'FAIL' }))
}
$invalidCode = 0
try {
    $invalidBody = @{ email = 'admin@bloodbridge.org'; password = 'definitely-not-the-password' } | ConvertTo-Json
    Invoke-WebRequest -Method Post -Uri "$BaseUrl/api/auth/login" -ContentType 'application/json' `
        -Body $invalidBody -UseBasicParsing -TimeoutSec 15 | Out-Null
    $invalidCode = 200
} catch {
    if ($_.Exception.Response) { $invalidCode = [int]$_.Exception.Response.StatusCode.value__ }
}
$invalidOk = ($invalidCode -eq 401)
if ($invalidOk) { $script:pass++ } else { $script:fail++ }
Write-Output ("POST   /api/auth/login (invalid password)               expected 401 actual {0,-3} {1}" -f $invalidCode, $(if ($invalidOk) { 'PASS' } else { 'FAIL' }))

Write-Output ''
Write-Output "== Authenticated reads =="
if ($patient) {
    Call-Api GET '/api/auth/me' $patient 200
    Call-Api GET '/api/patients/me' $patient 200
    Call-Api GET '/api/blood-requests/me' $patient 200
    Call-Api GET '/api/notifications' $patient 200
    Call-Api GET '/api/admin/registrations/pending' $patient 403
}
if ($hospital) {
    Call-Api GET '/api/auth/me' $hospital 200
    Call-Api GET '/api/hospitals/me' $hospital 200
    Call-Api GET '/api/hospitals/me/requests' $hospital 200
}
if ($govbank) {
    Call-Api GET '/api/blood-banks/me' $govbank 200
    Call-Api GET '/api/blood-banks/me/requests' $govbank 200
    Call-Api GET '/api/inventory/me' $govbank 200
    Call-Api GET '/api/inventory/transactions' $govbank 200
    Call-Api GET '/api/notifications' $govbank 200
}
if ($admin) {
    Call-Api GET '/api/admin/registrations/pending' $admin 200
    Call-Api GET '/api/users?size=5' $admin 200
}
Call-Api GET '/api/auth/me' 'not-a-real-token' 401

Write-Output ''
Write-Output ("SUMMARY: {0} passed, {1} failed" -f $script:pass, $script:fail)
if ($script:fail -gt 0) { exit 1 } else { exit 0 }
