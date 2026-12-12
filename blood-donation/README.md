# BloodBridge Backend (Spring Boot)

Centralized blood donation and blood bank management REST API.

- **Framework:** Spring Boot 4.2.0 (Java 21)
- **Persistence:** Spring Data JPA / Hibernate + MySQL 8 (`bloodbridge_db`)
- **Security:** Spring Security, BCrypt hashing, revocable opaque bearer tokens, role-based rules
- **Validation:** Bean Validation on all request DTOs
- **Frontend:** the React + Vite app in the repository root (untouched by this backend)

> **Safety note:** inventory records are *reported stock*, not proof that blood is
> clinically suitable for transfusion. The priority queue only orders work;
> authorised staff must review, approve and release blood. The payment module is
> a labelled sandbox demo — no real card data or gateway is used.

---

## 1. Prerequisites

- JDK 21 (verified here: Eclipse Temurin 21.0.13)
- MySQL 8 running on `localhost:3306` with database `bloodbridge_db`
- Maven is **not** required globally — use the included `mvnw.cmd`

---

## 2. Configure the database password

Never put the real password in `application.properties` or commit it.

**PowerShell**
```powershell
$env:DB_PASSWORD = "your-mysql-password"
```

**VS Code `launch.json`**
```json
{
  "type": "java",
  "name": "BloodBridgeApplication",
  "request": "launch",
  "mainClass": "Blood.Donation.BloodDonationApplication",
  "projectName": "blood-donation",
  "env": { "DB_PASSWORD": "your-mysql-password" }
}
```

Optional overrides: `DB_URL`, `DB_USERNAME`, `CORS_ALLOWED_ORIGINS`,
`AUTH_TOKEN_TTL_HOURS`, `UPLOADS_DIR`, `UPLOADS_MAX_BYTES`, `APP_SEED_ENABLED`.

---

## 3. Run in VS Code / terminal

```powershell
cd blood-donation
.\mvnw.cmd spring-boot:run
```

In VS Code: open the `blood-donation` folder, wait for Java import completion,
then run `BloodDonationApplication` (or use the `launch.json` above).

API base URL: `http://localhost:8080`

`application.properties` uses `spring.jpa.hibernate.ddl-auto=update` for local
development. It creates/updates tables but never drops data. For production,
add Flyway or Liquibase migrations and change this to `validate`.

### Demo accounts (local seeding)

Seeding is on by default (`APP_SEED_ENABLED=true`). Passwords are BCrypt-hashed
at startup; the default demo password is `demo123` and can be overridden with
`APP_SEED_DEMO_PASSWORD`.

| Email | Role | Password |
|---|---|---|
| `admin@bloodbridge.org` | ADMIN | `demo123` |
| `patient@bloodbridge.org` | PATIENT | `demo123` |
| `hospital@bloodbridge.org` | HOSPITAL | `demo123` |
| `govbank@bloodbridge.org` | GOVERNMENT_BLOOD_BANK | `demo123` |
| `privatebank@bloodbridge.org` | PRIVATE_BLOOD_BANK | `demo123` |

Public registration creates PATIENT (active immediately) or HOSPITAL / blood
bank accounts (pending administrator verification). ADMIN cannot be registered.

---

## 4. Authentication flow

```http
POST /api/auth/login
Content-Type: application/json

{"email":"patient@bloodbridge.org","password":"demo123"}
```

Response:
```json
{
  "accessToken": "<opaque token>",
  "tokenType": "Bearer",
  "expiresInSeconds": 86400,
  "user": { "id": 2, "email": "patient@bloodbridge.org", "fullName": "Aarav Sharma",
            "role": "patient", "accountStatus": "ACTIVE", "linkedEntityId": 1,
            "createdAt": "2026-12-10T10:00:00" }
}
```

Send the token on every later request:
```http
Authorization: Bearer <accessToken>
```

Only a SHA-256 hash of the token is stored in MySQL. `POST /api/auth/logout`
revokes it. Invalid/expired tokens receive a JSON `401`; insufficient role
receives a JSON `403`.

---

## 5. Implemented endpoints

| Method | Path | Allowed roles | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | public | Register patient/hospital/blood bank |
| POST | `/api/auth/login` | public | Issue bearer token |
| GET | `/api/auth/me` | authenticated | Current user profile |
| POST | `/api/auth/logout` | authenticated | Revoke token |
| POST | `/api/auth/change-password` | authenticated | Change own password |
| GET | `/api/users` | ADMIN | Paged user list |
| GET | `/api/users/role/{role}` | ADMIN | Users by role |
| GET | `/api/users/{id}` | self/ADMIN | User detail |
| PATCH | `/api/users/{id}/status` | ADMIN | Activate/suspend account |
| GET | `/api/patients/me` | PATIENT | Own profile |
| PATCH | `/api/patients/me` | PATIENT | Update own profile |
| GET | `/api/patients/blood-groups` | authenticated | Blood group reference data |
| GET | `/api/patients` | ADMIN | Paged patient list |
| GET | `/api/patients/{id}` | self/ADMIN | Patient detail |
| GET | `/api/hospitals/me` | HOSPITAL | Own profile |
| PATCH | `/api/hospitals/me` | HOSPITAL | Update own profile |
| GET | `/api/hospitals` | authenticated | Paged hospitals |
| GET | `/api/hospitals/{id}` | authenticated | Hospital detail |
| PATCH | `/api/hospitals/{id}/verification` | ADMIN | Approve/reject institution |
| GET | `/api/hospitals/me/requests` | HOSPITAL | Own requests |
| POST | `/api/hospitals/requests` | HOSPITAL | Create request |
| GET | `/api/hospitals/me/available-inventory` | HOSPITAL | Shared reported stock |
| GET | `/api/blood-banks/me` | bank | Own profile |
| PATCH | `/api/blood-banks/me` | bank | Update own profile |
| GET | `/api/blood-banks` | authenticated | Paged banks (`ownershipType`, `city`) |
| GET | `/api/blood-banks/{id}` | authenticated | Bank detail |
| PATCH | `/api/blood-banks/{id}/verification` | ADMIN | Approve/reject bank |
| GET | `/api/blood-banks/me/requests` | bank | Requests assigned to me |
| GET | `/api/blood-banks/me/requests/available` | bank | Unassigned open requests |
| GET | `/api/blood-banks/me/requests/fulfilled` | bank | Fulfilled requests |
| POST | `/api/blood-banks/me/requests/{id}/accept` | bank | Assign + under review |
| POST | `/api/inventory` | bank | Add stock batch |
| PATCH | `/api/inventory/{id}/adjust` | owning bank | Signed stock adjustment |
| PATCH | `/api/inventory/{id}/expire` | owning bank | Mark batch expired |
| GET | `/api/inventory/me` | bank | Own stock |
| GET | `/api/inventory/shared` | authenticated | Shared reported stock |
| GET | `/api/inventory/bank/{bankId}` | authenticated | One bank's reported stock |
| POST | `/api/inventory/donations` | bank | Record donation + stock batch |
| GET | `/api/inventory/donations` | bank | Own donations |
| GET | `/api/inventory/transactions` | bank | Stock audit trail |
| POST | `/api/blood-requests` | PATIENT/HOSPITAL | Create request |
| GET | `/api/blood-requests/queue` | authenticated | Priority-ordered work list |
| POST | `/api/blood-requests/queue/claim` | bank/ADMIN | Claim next request |
| GET | `/api/blood-requests/suggestions` | authenticated | Nearby banks (informational) |
| GET | `/api/blood-requests/me` | authenticated | Own requests |
| GET | `/api/blood-requests/history` | authenticated | Own request history |
| GET | `/api/blood-requests` | bank/ADMIN | Paged requests (`status`) |
| GET | `/api/blood-requests/{id}` | involved/staff | Request detail |
| PATCH | `/api/blood-requests/{id}/status` | staff/requester | Status transition |
| POST | `/api/blood-requests/{id}/assign` | bank/ADMIN | Assign a bank |
| POST | `/api/blood-requests/{id}/approve` | owning bank/ADMIN | Reserve stock |
| POST | `/api/blood-requests/{id}/reject` | owning bank/ADMIN | Reject request |
| POST | `/api/blood-requests/{id}/cancel` | requester | Cancel request |
| POST | `/api/blood-requests/{id}/fulfill` | owning bank/ADMIN | Issue reserved units |
| GET | `/api/notifications` | authenticated | Own notifications (paged) |
| GET | `/api/notifications/unread-count` | authenticated | Unread count |
| POST | `/api/notifications` | ADMIN | Create notification |
| PATCH | `/api/notifications/{id}/read` | recipient | Mark read |
| POST | `/api/notifications/read-all` | authenticated | Mark all own as read |
| POST | `/api/documents` | authenticated | Upload (multipart, private) |
| GET | `/api/documents` | authenticated | Own document metadata |
| GET | `/api/documents/request/{id}` | involved/staff | Request documents |
| GET | `/api/documents/{id}/download` | authorised only | Private download |
| DELETE | `/api/documents/{id}` | owner/ADMIN | Delete document |
| POST | `/api/demo/payments` | authenticated | **DEMO ONLY** sandbox record |
| GET | `/api/demo/payments` | authenticated | Own demo records |

Paged endpoints accept `?page=0&size=20&sort=...`.

---

## 6. Example requests and responses

**Register**
```http
POST /api/auth/register
{"email":"patient2@example.com","password":"strongpass123","fullName":"New Patient",
 "role":"patient","bloodGroup":"A+","location":"Pune","latitude":18.52,"longitude":73.85}
```
`201 Created` →
```json
{"id":8,"email":"patient2@example.com","fullName":"New Patient","role":"patient",
 "accountStatus":"ACTIVE","linkedEntityId":7,"createdAt":"2026-12-10T11:00:00"}
```

**Create a blood request**
```http
POST /api/blood-requests
{"bloodGroup":"O+","component":"Packed Red Blood Cells (PRBC)","requiredUnits":2,
 "priority":"critical emergency","location":"Mumbai","latitude":19.076,"longitude":72.8777}
```
`201 Created` →
```json
{"id":5,"requesterId":2,"requesterType":"patient","bloodGroup":"O+",
 "component":"Packed Red Blood Cells (PRBC)","requiredUnits":2,"priority":"critical emergency",
 "status":"PENDING","requestDate":"2026-12-10T11:05:00"}
```

**Adjust stock (owner only)**
```http
PATCH /api/inventory/1/adjust
{"unitsDelta":-2,"reason":"Approved manual adjustment"}
```
`200 OK` → updated `InventoryDto`. Negative result → `409 Conflict`.

**Approve a request**
```http
POST /api/blood-requests/5/approve
```
`200 OK` with `status: "APPROVED"`; insufficient reported stock → `409 Conflict`.
A second approval of the same request returns `400 Bad Request` with a
message saying the request is already `APPROVED`.

**Validation error**
```json
{"timestamp":"2026-12-10T11:10:00","status":400,"error":"Validation failed",
 "message":"Please correct the highlighted fields.","path":"/api/auth/register",
 "fieldErrors":{"email":"must be a well-formed email address"}}
```

---

## 7. Priority queue (DSA)

1. MySQL is the permanent source of truth; no queue is only in memory.
2. `GET /api/blood-requests/queue` reads all `PENDING`/`UNDER_REVIEW` rows and
   sorts by **priority rank** (`CRITICAL_EMERGENCY` → `SCHEDULED_REQUIREMENT`),
   then by **request date** — FIFO inside the same priority.
3. `POST /api/blood-requests/queue/claim` walks that order and re-reads each
   candidate with a **pessimistic write lock**; it re-checks status before
   marking the request `UNDER_REVIEW`. That prevents duplicate processing.
4. Priority is a work list only — never an automatic medical decision.

## 8. Inventory isolation

`InventoryItem.bloodBankId` belongs to exactly one bank. Every mutating service
method loads the bank from the *caller's* account and compares it to the row's
owner; a mismatch returns `403 Forbidden`. Admins can view everything but
cannot modify stock unless they are the owning bank account. Stock updates use
pessimistic locking plus a non-negative/unreserved-range check, and every
change writes an `InventoryTransaction` audit row.

## 9. Connecting the React frontend

The React app currently reads `src/data/mockService.js`. To connect it:

1. Add an API client that posts to `/api/auth/login`, stores `accessToken`, and
   sends `Authorization: Bearer <token>` on each request.
2. Replace mock calls with `fetch` calls to the paths in section 5.
3. Keep the Vite dev origin (`http://localhost:5173`) — it is already allowed by
   CORS. Add other origins with `CORS_ALLOWED_ORIGINS` if needed.
4. Map frontend labels to API values: roles `patient`, `hospital`,
   `government`, `private`; priorities use the labels in `RequestPriority`.
   The backend enums already accept the frontend's friendly labels for blood
   groups and components.

No frontend files were modified by this backend work.

## 10. Tests

```powershell
.\mvnw.cmd clean test
```

Tests use an in-memory H2 database (`src/test/resources/application.properties`)
and never touch the real MySQL database. They cover authentication, validation,
role/ownership rules, stock safety, request lifecycle, duplicate guards, the
priority queue, suggestions and notifications.
