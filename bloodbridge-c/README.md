# BloodBridge C Backend

A complete rewrite of the Java Spring Boot backend in C. Uses raw POSIX sockets for the HTTP server, MySQL C client for database access, and cJSON for JSON handling.

## Prerequisites

On Linux (Ubuntu/Debian):
```bash
sudo apt-get install build-essential libmysqlclient-dev libssl-dev
```

On Windows with MinGW:
- Install MinGW-w64
- Install MySQL C Connector (libmysql)
- Install OpenSSL development headers

## Build

```bash
cd bloodbridge-c
make
```

## Run

```bash
# Set database credentials (never hardcode)
export DB_HOST=localhost
export DB_PORT=3306
export DB_USERNAME=root
export DB_PASSWORD=your-mysql-password
export DB_NAME=bloodbridge_db

./bloodbridge
```

Server listens on `http://localhost:8080`.

## Database Schema

Run this against your MySQL `bloodbridge_db` database:

```sql
CREATE TABLE IF NOT EXISTS bb_users (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(190) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    phone VARCHAR(40),
    role VARCHAR(40) NOT NULL,
    account_status VARCHAR(30) DEFAULT 'ACTIVE',
    linked_entity_id BIGINT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bb_auth_tokens (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    token_hash VARCHAR(128) UNIQUE NOT NULL,
    user_id BIGINT NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES bb_users(id)
);

CREATE TABLE IF NOT EXISTS bb_blood_banks (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(200) NOT NULL,
    code VARCHAR(20),
    ownership_type VARCHAR(20),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    contact_phone VARCHAR(40),
    contact_email VARCHAR(190),
    verification_status VARCHAR(30) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES bb_users(id)
);

CREATE TABLE IF NOT EXISTS bb_hospitals (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    name VARCHAR(200) NOT NULL,
    registration_number VARCHAR(100),
    address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    contact_phone VARCHAR(40),
    contact_email VARCHAR(190),
    beds INT,
    verification_status VARCHAR(30) DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES bb_users(id)
);

CREATE TABLE IF NOT EXISTS bb_inventory (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    blood_bank_id BIGINT NOT NULL,
    blood_group VARCHAR(20) NOT NULL,
    component VARCHAR(50) NOT NULL,
    batch_number VARCHAR(60) NOT NULL,
    total_units INT NOT NULL DEFAULT 0,
    available_units INT NOT NULL DEFAULT 0,
    reserved_units INT NOT NULL DEFAULT 0,
    collection_date DATE,
    expiry_date DATE,
    status VARCHAR(20) DEFAULT 'AVAILABLE',
    clinical_release_note VARCHAR(300),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (blood_bank_id) REFERENCES bb_blood_banks(id)
);

CREATE TABLE IF NOT EXISTS bb_blood_requests (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    requester_id BIGINT NOT NULL,
    requester_type VARCHAR(40) NOT NULL,
    patient_name VARCHAR(200),
    blood_group VARCHAR(20) NOT NULL,
    component VARCHAR(50) NOT NULL,
    required_units INT NOT NULL,
    reserved_units INT NOT NULL DEFAULT 0,
    priority VARCHAR(30) NOT NULL,
    required_at DATETIME,
    request_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    location VARCHAR(200),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    status VARCHAR(20) DEFAULT 'PENDING',
    assigned_blood_bank_id BIGINT,
    rejection_reason VARCHAR(500),
    approved_at DATETIME,
    fulfilled_at DATETIME,
    processed_at DATETIME,
    processed_by VARCHAR(190),
    notes TEXT,
    FOREIGN KEY (requester_id) REFERENCES bb_users(id),
    FOREIGN KEY (assigned_blood_bank_id) REFERENCES bb_blood_banks(id)
);

CREATE TABLE IF NOT EXISTS bb_patients (
    id BIGINT PRIMARY KEY AUTO_INCREMENT,
    user_id BIGINT NOT NULL UNIQUE,
    full_name VARCHAR(200) NOT NULL,
    age INT,
    blood_group VARCHAR(10),
    phone VARCHAR(40),
    email VARCHAR(190),
    location VARCHAR(200),
    latitude DECIMAL(10,8),
    longitude DECIMAL(11,8),
    preferred_hospital VARCHAR(200),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES bb_users(id)
);
```

## API Endpoints

| Method | Path | Description | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/register` | Register user | No |
| POST | `/api/auth/login` | Login, get bearer token | No |
| GET | `/api/auth/me` | Get current user profile | Yes |
| POST | `/api/auth/logout` | Revoke token | Yes |
| GET | `/api/blood-banks` | List blood banks | Yes |
| GET | `/api/blood-banks/:id` | Get blood bank detail | Yes |
| POST | `/api/inventory` | Add stock batch | Yes (bank) |
| GET | `/api/inventory/me` | My stock | Yes (bank) |
| GET | `/api/inventory/shared` | Shared reported stock | Yes |
| POST | `/api/blood-requests` | Create blood request | Yes |
| GET | `/api/blood-requests/me` | My requests | Yes |
| GET | `/api/blood-requests/queue` | Priority queue | Yes |
| GET | `/api/hospitals` | List hospitals | Yes |
| GET | `/api/patients/blood-groups` | Blood group reference | Yes |

## Patient vs Hospital Identification

During registration, the client sends a `role` field:
- `"role": "patient"` → creates user with role `patient`, account is ACTIVE immediately
- `"role": "hospital"` → creates user with role `hospital`, account is PENDING_APPROVAL until admin verifies
- `"role": "government_blood_bank"` → government blood bank
- `"role": "private_blood_bank"` → private blood bank

The `role` is stored on the `User` row. On every request, the bearer token resolves to a user whose `role` field tells the backend whether the caller is a patient, hospital, or blood bank.

There is **no donor concept** — the system is purely about connection between blood banks, hospitals, and patients.

## Notes

- This is a foundational C implementation. Some endpoints from the Java version (document upload, demo payments, change-password, hospital verification, request approve/reject/fulfill) can be added by following the same handler pattern.
- BCrypt uses the system `crypt()` function with `$2a$` cost 10.
- Tokens are opaque random strings; only SHA-256 hashes are stored in the database.
- CORS is configured for `http://localhost:5173` (Vite dev server).