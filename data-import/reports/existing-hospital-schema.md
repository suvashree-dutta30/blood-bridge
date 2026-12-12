# Existing Hospital Database Schema — Inspection Report

## 1. Hospital JPA Entity

**File:** `blood-donation/src/main/java/Blood/Donation/entity/Hospital.java`  
**Package:** `Blood.Donation.entity`  
**Table name:** `bb_hospitals`  
**Annotations:** `@Entity`, `@Table(name = "bb_hospitals")`, Lombok `@Getter @Setter @NoArgsConstructor`

### Entity fields (with JPA column mappings)

| Java field | Column name | JPA type | Column type (inferred) | Nullable | Unique | Default |
|------------|-------------|----------|------------------------|----------|--------|---------|
| `id` | `id` | `Long` | BIGINT | NO | PK (auto) | — |
| `user` | `user_id` | `User` (@OneToOne) | BIGINT (FK to bb_users.id) | NO | YES | — |
| `name` | `name` | `String` | VARCHAR(200) | NO | NO | — |
| `registrationNumber` | `registration_number` | `String` | VARCHAR(80) | YES | YES | — |
| `address` | `address` | `String` | VARCHAR(300) | YES | NO | — |
| `city` | `city` | `String` | VARCHAR(100) | YES | NO | — |
| `state` | `state` | `String` | VARCHAR(100) | YES | NO | — |
| `latitude` | `latitude` | `Double` | DOUBLE | YES | NO | — |
| `longitude` | `longitude` | `Double` | DOUBLE | YES | NO | — |
| `contactPhone` | `contact_phone` | `String` | VARCHAR(40) | YES | NO | — |
| `contactEmail` | `contact_email` | `String` | VARCHAR(190) | YES | NO | — |
| `beds` | `beds` | `Integer` | INTEGER | YES | NO | — |
| `verificationStatus` | `verification_status` | `VerificationStatus` (enum) | VARCHAR(20) | NO | NO | PENDING |
| `createdAt` | `created_at` | `LocalDateTime` | TIMESTAMP | YES | NO | CURRENT_TIMESTAMP |

## 2. Hospital Repository

**File:** `blood-donation/src/main/java/Blood/Donation/repository/HospitalRepository.java`  
**Interface:** `HospitalRepository extends JpaRepository<Hospital, Long>`

### Custom query methods

| Method | Purpose |
|--------|---------|
| `Optional<Hospital> findByUserId(Long userId)` | Find hospital by linked user ID |
| `Optional<Hospital> findByRegistrationNumber(String registrationNumber)` | Find hospital by registration number |
| `Page<Hospital> findByCityContainingIgnoreCase(String city, Pageable pageable)` | Paged search by city |

## 3. MySQL Table Structure — Database Access Limitation

**Could not inspect the live `bb_hospitals` table in MySQL.**

- MySQL 8.0 is installed and listening on `localhost:3306`.
- Connection attempt with `mysql -u root` returned: `ERROR 1045 (28000): Access denied for user 'root'@'localhost' (using password: NO)`.
- The `DB_PASSWORD` environment variable is not set.
- The `application.properties` uses `${DB_PASSWORD:}` (defaults to empty string), which does not match the actual MySQL root password.

**All column and type information below is inferred from the JPA entity annotations**, which Hibernate uses with `spring.jpa.hibernate.ddl-auto=update` to create/update the schema.

## 4. Existing Columns and Data Types (from JPA entity)

| Column | SQL type (inferred) | Constraints |
|--------|---------------------|-------------|
| id | BIGINT | PRIMARY KEY, AUTO_INCREMENT |
| user_id | BIGINT | NOT NULL, UNIQUE, FK → bb_users(id) |
| name | VARCHAR(200) | NOT NULL |
| registration_number | VARCHAR(80) | UNIQUE |
| address | VARCHAR(300) | — |
| city | VARCHAR(100) | — |
| state | VARCHAR(100) | — |
| latitude | DOUBLE | — |
| longitude | DOUBLE | — |
| contact_phone | VARCHAR(40) | — |
| contact_email | VARCHAR(190) | — |
| beds | INTEGER | — |
| verification_status | VARCHAR(20) | NOT NULL, DEFAULT 'PENDING' |
| created_at | TIMESTAMP | DEFAULT CURRENT_TIMESTAMP |

## 5. Field Existence Check

| Required field | Exists in bb_hospitals? | Column name | Notes |
|----------------|------------------------|-------------|-------|
| Hospital name | ✅ Yes | `name` | VARCHAR(200), NOT NULL |
| Address | ✅ Yes | `address` | VARCHAR(300) |
| District | ❌ No | — | **Not present** in entity or table |
| State | ✅ Yes | `state` | VARCHAR(100) |
| Phone number | ✅ Yes | `contact_phone` | VARCHAR(40) |
| Latitude | ✅ Yes | `latitude` | DOUBLE |
| Longitude | ✅ Yes | `longitude` | DOUBLE |
| Data source | ❌ No | — | **Not present** — no column to track CSV import provenance |
| Verification status | ✅ Yes | `verification_status` | VARCHAR(20), NOT NULL, DEFAULT 'PENDING' |

### Missing fields for CSV import
Two fields from the hospital directory CSV have no corresponding column in `bb_hospitals`:
1. **District** — the CSV has a `District` column, but `bb_hospitals` has no `district` column (only `city` and `state`).
2. **Data source** — no column to track that a record originated from the hospital directory CSV import.

## 6. Existing Hospital Records and Duplicate Detection

### Seeded hospital records (from `DataInitializer.java`)

The application seeds one hospital record on startup (when `APP_SEED_ENABLED=true`):

| Field | Value |
|-------|-------|
| Email (via bb_users) | `hospital@bloodbridge.org` |
| Password | `demo123` (BCrypt-hashed) |
| Full name | `Central Medical Grid, Mumbai` |
| Role | `HOSPITAL` |
| Account status | `ACTIVE` |
| Hospital name | `Central Medical Grid, Mumbai` |
| Registration number | `MH-HOSP-1001` |
| City | `Mumbai` |
| State | `Maharashtra` |
| Latitude | `19.076` |
| Longitude | `72.8777` |
| Contact phone | `+91 22 4000 1000` |
| Contact email | `blood@cmg-hospital.org` |
| Beds | `1200` |
| Verification status | `APPROVED` |

### Duplicate-detection fields available

| Field | Unique constraint | Suitable for duplicate detection? |
|-------|-------------------|-----------------------------------|
| `email` (in bb_users) | YES (unique constraint) | ✅ Best candidate — one user = one hospital |
| `registration_number` | YES (unique) | ✅ Good candidate if CSV has registration numbers |
| `user_id` (in bb_hospitals) | YES (unique, FK) | ✅ Enforces one hospital record per user |
| `name` | NO | ⚠️ Not unique — multiple hospitals can share a name |
| `contact_phone` | NO | ⚠️ Not unique |
| `contact_email` | NO | ⚠️ Not unique |

**Note:** The CSV file (`hospital_directory.csv`) does not appear to have a `registration_number` column based on the inspected headers. Its unique identifiers are `Sr_No` and potentially a combination of `Hospital_Name` + `Address` + `State`. Duplicate detection during import would need to rely on name + address + state matching, or require adding a registration/unique ID column.

## 7. Summary of Gaps for CSV Import

| Gap | Impact | Recommendation |
|-----|--------|----------------|
| No `district` column | CSV `District` data cannot be stored | Add `district` VARCHAR(100) column to `bb_hospitals` |
| No `data_source` column | Cannot track CSV-imported records vs. manually created ones | Add `data_source` VARCHAR(50) column (e.g., `'HOSPITAL_DIRECTORY_CSV'`) |
| No `registration_number` in CSV | Cannot use CSV's Sr_No as unique key reliably | Match on name + address + state, or add external ID column |
| MySQL inaccessible | Cannot verify actual table schema or existing row count | Set `DB_PASSWORD` env var and re-inspect |

---

**Report saved:** `data-import/reports/existing-hospital-schema.md`  
**No modifications made** to Java files, database tables, existing records, or CSV files.  
**No migrations or imports were run.**