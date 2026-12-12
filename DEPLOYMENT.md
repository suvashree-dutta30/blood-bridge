# BloodBridge Deployment Guide (Vercel frontend + hosted Spring Boot backend + hosted MySQL)

This guide documents the exact production architecture. **Nothing here is claimed as deployed**: the steps below require accounts and credentials that only the project owner can provide. No public URL is invented.

## Architecture

```
Browser
  └─ Vercel (React/Vite frontend, HTTPS)         VITE_API_BASE_URL=https://<backend-host>
       └─ Spring Boot backend (Java 21, HTTPS)     CORS_ALLOWED_ORIGINS=https://<vercel-domain>
            └─ Hosted MySQL 8 (bloodbridge_db)     DB_URL / DB_USERNAME / DB_PASSWORD (server-side only)
```

## 1. Frontend on Vercel

1. Import the GitHub repository `https://github.com/suvashree-dutta30/blood-bridge.git` in Vercel.
2. Framework preset: **Vite**. Build command `npm run build`, output directory `dist` (also declared in `vercel.json`, including the SPA rewrite to `index.html`).
3. Environment variable (Production + Preview):
   - `VITE_API_BASE_URL=https://<your-backend-host>` (no trailing slash)
4. Deploy. Every variable prefixed `VITE_` is **public** in the browser bundle: never put database passwords or secrets in it.

## 2a. Railway MySQL plugin mapping

When the MySQL plugin is attached to the Railway project it injects these variables, which the backend now reads directly (no secrets are stored in the repository):

| Railway variable | Maps to | Spring property |
|---|---|---|
| `MYSQLHOST` | MySQL host | `spring.datasource.url` |
| `MYSQLPORT` | MySQL port | `spring.datasource.url` |
| `MYSQLDATABASE` | Database name | `spring.datasource.url` |
| `MYSQLUSER` | Database user | `spring.datasource.username` |
| `MYSQLPASSWORD` | Database password | `spring.datasource.password` |
| `MYSQL_SSL` *(optional)* | `true` for the public TCP proxy | JDBC `useSSL` |

`DB_URL`, `DB_USERNAME` and `DB_PASSWORD` still override everything, so local MySQL development is unchanged. `PORT` is honored for the HTTP server.

Recommended Railway service variables:
```
SPRING_PROFILES_ACTIVE=prod
CORS_ALLOWED_ORIGINS=https://<your-vercel-domain>
APP_SEED_ENABLED=false
UPLOADS_DIR=/data/uploads      # only if a volume is attached
```
The `prod` profile defaults `spring.jpa.hibernate.ddl-auto` to `validate` (set `DDL_AUTO=update` for the first run against an empty schema) and disables demo seeding.

## 2. Backend hosting (Render / Railway / Fly.io / any Java 21 container host)

The repository includes `blood-donation/Dockerfile` (Java 21 + Maven build).

Required environment variables (server-side only):

| Variable | Example | Notes |
|---|---|---|
| `DB_URL` | `jdbc:mysql://<host>:3306/bloodbridge_db?useSSL=true&serverTimezone=UTC` | Hosted MySQL JDBC URL |
| `DB_USERNAME` | `<db user>` | |
| `DB_PASSWORD` | `<db password>` | Never commit or expose to the frontend |
| `CORS_ALLOWED_ORIGINS` | `https://<your-app>.vercel.app` | Comma-separated allowed origins |
| `AUTH_TOKEN_TTL_HOURS` | `24` | |
| `APP_SEED_ENABLED` | `false` in production | Demo seeding must be off |
| `APP_SEED_RESET_DEMO_PASSWORDS` | `false` | Must stay off |
| `UPLOADS_DIR` | `/data/uploads` | Persistent disk if documents are used |

Port: the app reads `server.port` (default 8080); most hosts inject `PORT`. If your host sets `PORT`, add `-Dserver.port=$PORT` or set `SERVER_PORT`.

Health check: `GET /api/health` (public, returns `{"status":"UP","service":"blood-donation","timestamp":"..."}`).

Production database note: `spring.jpa.hibernate.ddl-auto=update` is a local-development default. For production prefer managed migrations (Flyway/Liquibase) and `validate`.

## 3. Hosted MySQL

- Create a managed MySQL 8 instance (PlanetScale, Railway, Aiven, AWS RDS, etc.).
- Create the `bloodbridge_db` schema (or allow the JDBC URL option if supported).
- Migrate existing local data with `mysqldump` → restore, then verify row counts before pointing production traffic at it. Never paste credentials into chat, Git, reports, or Vercel frontend variables.
- Seed/demo accounts must be disabled in production (`APP_SEED_ENABLED=false`).

## 4. Verification checklist (after real credentials exist)

- [ ] `https://<backend-host>/api/health` returns 200 with `status: UP`.
- [ ] `POST /api/auth/login` works from the deployed frontend origin (no CORS error).
- [ ] Vercel build has `VITE_API_BASE_URL` set (no `localhost` requests in the browser network tab).
- [ ] SPA deep links (e.g. `/map`) return the app, not 404.
- [ ] Registration + admin approval + login works for hospital/blood bank.
- [ ] No `VITE_` variable contains a secret.

## 5. What is currently missing in this environment

- No Vercel CLI/account token → frontend not deployed.
- No backend hosting account/token → backend not deployed.
- No hosted MySQL instance/credentials → production database not provisioned.
- Local MySQL password not available → West Bengal directory import not executed.

Provide these credentials/accounts (locally or through the hosting dashboards) and the steps above complete the deployment.
