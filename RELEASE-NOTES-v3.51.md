# Karibu Kenya v3.51 — Deployment preparation

- Added `npm run check:production-readiness`, a configuration-only production preflight. It checks production mode, HTTPS public and email URLs, a long webhook signing secret, PostgreSQL URL, PostgreSQL TLS and certificate validation, demo-seed override, bootstrap-secret cleanup, sender identity and port validity. It never prints database credentials or secrets.
- Added a unit test for successful, failed and warning-only environment configurations.
- Added a Node.js 20 Dockerfile and `.dockerignore`. The image intentionally excludes `.env` files and the local JSON data store.
- Added `DEPLOYMENT-RUNBOOK-v3.51.md` covering one-instance deployment, verified data migration, secrets, PostgreSQL readiness, health checks, backups and remaining launch gates.
- Updated the health endpoint, startup log and service-worker cache release identifiers to 3.51.0.

## Validation

Run `npm run test:production-readiness`, `npm run test:security`, `npm run check:production-readiness` (with actual production secrets set), and `npm run check:postgres-readiness` against the target database before deployment.

## Limitations

This release does not deploy the application, configure a domain, connect to a live database/email provider, migrate real user data, perform a restore drill, or produce a signed Android APK/AAB. PostgreSQL runtime remains single-instance and JSONB-state-led for most marketplace writes.
