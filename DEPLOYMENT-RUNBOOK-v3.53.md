# Karibu Kenya v3.53 — provider-neutral deployment runbook

This release prepares operational checks for hosting. It does **not** create a hosting account, purchase a domain, provision PostgreSQL, or deploy the app.

## Hosting requirements

- Node.js 20 or newer, or a Docker-compatible host.
- One application instance only until the PostgreSQL advisory-lock design is changed.
- Managed PostgreSQL with automated backups and a tested restore process.
- HTTPS and a domain you control. Android Chrome PWA installation requires a secure HTTPS origin (localhost is the development exception).
- A transactional email provider with an HTTPS webhook that validates `X-Karibu-Signature`.

## Health checks

- `GET /api/health` — liveness only. HTTP 200 means the process is responding.
- `GET /api/ready` — readiness. HTTP 200 means the configured storage backend reports ready; HTTP 503 means it does not.
- Configure the hosting platform's readiness/health probe to use `/api/ready` where supported. Use `/api/health` only for a process-liveness probe.
- The Docker image includes a health check against `/api/ready`.

## Prepare and verify

```bash
npm install
npm run test:deployment-operations
npm run test:security
npm run test:pwa
npm run check:deployment
npm run check:postgres-readiness
```

Set the required production environment variables in the host's secret manager, not in source control. Then build the image:

```bash
docker build -t karibu-kenya:3.53 .
```

Before public launch, complete the production configuration preflight, database migration and live readiness check, email delivery test, backup/restore drill, and end-to-end tests of registration, verification, login/logout, password recovery, seller listings, image upload, discovery, contact, moderation and admin access.

## Current architecture constraints

- The runtime's PostgreSQL session advisory lock means only one app instance should use the database at a time.
- Many marketplace collections still use a JSONB state document as the write source of truth; normalized tables are partial projections.
- In-memory rate limits are per process and are not shared across instances.
- The environment checker is configuration-only; it does not prove database connectivity or email delivery.
- The current Android experience is a PWA, not a signed native Android package.

## Still needs a user decision

Choose a hosting approach (managed Node.js hosting or a VPS/Docker host) and a domain. Compare actual provider pricing and data-region terms before purchasing. No provider is assumed in this package.
