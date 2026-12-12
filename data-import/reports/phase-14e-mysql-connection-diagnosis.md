# Phase 14E — Local MySQL Connection Diagnosis (Read-only)

**Date:** 2026-12-12  
**Scope:** Diagnose why Spring Boot backend fails at startup with `Access denied for user 'root'@'localhost' (using password: NO)`. No database, user, schema, credential, or configuration file changes were made.

---

## 1) Configuration inspected (exact files)

- **Primary config:** `blood-donation/src/main/resources/application.properties`
- **Other Spring profile files checked:** No `application-*.properties` / `application-*.yml` / `application-*.yaml` found under `blood-donation/src/main/resources` besides `application.properties`.
- **Repo-wide env files checked (shallow):** No `.env*` files found under the repo tree in the searched locations (none listed). No credentials should be committed to repo files.

---

## 2) How DB connection values are read (from `application.properties`)

- **Datasource URL:**  
  `spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/bloodbridge_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC}`
- **Username:**  
  `spring.datasource.username=${DB_USERNAME:root}` (default: `root` if `DB_USERNAME` not set)
- **Password:**  
  `spring.datasource.password=${DB_PASSWORD:}` (default: **empty string** if `DB_PASSWORD` not set)
- **Driver:** `com.mysql.cj.jdbc.Driver`
- **JPA:** `spring.jpa.hibernate.ddl-auto=update` (local/dev behavior as documented). No Flyway/Liquibase config shown in the inspected file.

**Meaning of the observed error:**  
`Access denied for user 'root'@'localhost' (using password: NO)` means the MySQL server received a connection attempt for user `root` from `localhost` **with no password supplied** by the client. This matches `DB_PASSWORD` defaulting to empty when not set in the environment where the backend process runs.

---

## 3) Documented/local setup hints found

- `application.properties` includes a security note:
  - “MySQL password is NEVER written here.”  
  - Example guidance (in comments): set `DB_PASSWORD` via environment (PowerShell ` $env:DB_PASSWORD = "..." `, CMD `set DB_PASSWORD=...`, or VS Code launch.json / gitignored local env file — not committed).
- No `README.md` found at repo root or under `blood-donation/` in the inspected tree (none listed). No additional setup docs referenced for DB beyond comments in `application.properties`.

---

## 4) Safe configuration instructions (do **not** paste passwords into repo/docs/chat logs)

You must provide the **existing** local MySQL account password via environment variables at backend startup time. **Do not** hardcode passwords in `application.properties` or commit them.

### Recommended (PowerShell) — set only for the current session before starting backend
1. Open PowerShell in the repo root (or anywhere), then:
   - Set variables (replace the placeholder text conceptually in your mind; **type your real password only in the terminal, never paste into shared docs**):
     - `$env:DB_PASSWORD = "<your-existing-mysql-root-password>"`
   - Optional overrides if your setup differs:
     - `$env:DB_USERNAME = "root"` (only if different)
     - `$env:DB_URL = "jdbc:mysql://localhost:3306/bloodbridge_db?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"` (only if different host/port/db name)
2. Start backend from `blood-donation`:
   - `cd blood-donation`
   - `.\mvnw.cmd spring-boot:run`

### Alternative: CMD
- `set DB_PASSWORD=<your-existing-mysql-root-password>` (then run Maven from the same shell)

### Alternative: IDE (VS Code) launch configuration
- Add environment entries in a **local, gitignored** launch configuration (e.g. `DB_PASSWORD`, optionally `DB_USERNAME`, `DB_URL`). Do **not** commit real secrets.

### Database name / port (from config)
- **Database name:** `bloodbridge_db` (from default URL path)
- **Port:** `3306` (from default URL)
- **Host:** `localhost`
- **URL flags (default):** `createDatabaseIfNotExist=true`, `useSSL=false`, `allowPublicKeyRetrieval=true`, `serverTimezone=UTC`

**Note:** `createDatabaseIfNotExist=true` allows MySQL to create the database if the authenticated user has privileges — this is a JDBC URL behavior; it still requires a **valid authenticated connection** to the MySQL server first.

---

## 5) MySQL service / listener checks (read-only)

Observed on this machine (PowerShell):
- **Services (MySQL-related):**
  - `MySQL8` — **Running**, StartType **Automatic**
  - `MySQL80` — **StartPending**, StartType **Automatic** (state may indicate an issue; not changed here)
- **Port 3306 listener (TCP):** a listener is present on local port **3306** (observed via `Get-NetTCPConnection -LocalPort 3306` in this session).

**Interpretation:** A MySQL server instance appears to be listening on port 3306, but **authentication fails** for the backend because **no password is supplied** by the application environment. This is **not** evidence that credentials are correct—only that the client reached auth and was rejected due to missing password in the app’s configuration.

---

## 6) Exact cause (summary)

1. Backend reads DB settings from environment variables with defaults in `application.properties`: `DB_USERNAME=root`, `DB_PASSWORD` **empty**.
2. The running backend process in the failed start had **no `DB_PASSWORD` set**, so the JDBC connection used an empty password.
3. MySQL on `localhost:3306` rejected authentication for `root` with “no password”, producing: **`Access denied for user 'root'@'localhost' (using password: NO)`**.
4. As a result, Spring Boot/Hikari could not obtain a JDBC connection and the application failed to start (so API on port 8080 was not healthily serving).

---

## 7) What was NOT done (strict restrictions respected)

- No MySQL password printed, requested to be stored in this report, or changed.
- No MySQL user/database created or altered.
- No tables/schema modified; no migrations/imports run.
- No authentication disabled.
- No secrets written into repo files or frontend files.
- No change made to `application.properties` to hardcode a password.
- No service start/stop or configuration changes performed on MySQL.

---

## 8) Next manual steps (safe)

1. Confirm you know the correct password for the MySQL account your app should use (commonly `root` on local dev). **Do not share it here.**
2. Start the backend with `DB_PASSWORD` set **only in that shell/session** (or a local gitignored IDE env), using the commands in section 4.
3. If authentication still fails after setting the correct password, the issue is likely wrong password, wrong user, host/auth plugin differences, or MySQL not accepting that auth method from the client—diagnose by testing credentials with a MySQL client **outside** this repo workflow if desired; **do not** reset passwords or change users as part of this phase.
4. Once backend starts successfully against MySQL, re-run the Phase 14D smoke test (frontend + browser) against a healthy backend.