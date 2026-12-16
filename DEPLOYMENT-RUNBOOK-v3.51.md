# Karibu Kenya v3.53 — deployment preparation

This release adds a Docker image definition and a configuration-only production preflight. It does **not** deploy the service or certify it for public launch.

## Architecture and hard limits

- Deploy one application instance only. PostgreSQL runtime storage holds a session-level advisory lock; a second instance using the same database will refuse to start.
- Use managed PostgreSQL with automated backups and tested restore procedures. `DATABASE_URL` is required for production deployment.
- The runtime still stores most marketplace collections in one JSONB state document. Normalized relational tables are partial projections, not the authoritative write model for every feature.
- The container deliberately excludes `data/store.json` and local environment files. Before first production startup, import the verified real dataset into PostgreSQL using the documented migration process. The app will not invent a production data row when the database is empty.
- The Android experience is currently a PWA installable from a supported browser, not a signed native APK/AAB.

## Required environment

Configure these as hosting-provider secrets/environment variables; do not commit them:

- `NODE_ENV=production`
- `PORT` (the hosting provider's assigned port; defaults to 8080)
- `KARIBU_PUBLIC_URL=https://your-real-domain`
- `KARIBU_EMAIL_WEBHOOK_URL=https://your-email-provider-webhook`
- `KARIBU_EMAIL_WEBHOOK_SECRET` (unique random value, at least 32 characters; your webhook must verify `X-Karibu-Signature`)
- `KARIBU_EMAIL_FROM` (verified sender identity)
- `DATABASE_URL` (managed PostgreSQL connection URL)
- `PGSSL=true`
- `PGSSL_REJECT_UNAUTHORIZED=true`

`KARIBU_ADMIN_BOOTSTRAP_SECRET` is only for the first administrator setup. Remove it immediately after the first administrator has been created. Never set `KARIBU_ALLOW_DEMO_SEED=true` in production.

## Pre-deployment checks

1. On the source package, run `npm install`.
2. Run `npm run check:production-readiness` with the production environment variables configured. This reports missing or unsafe configuration without printing secrets.
3. Run `npm run check:postgres-readiness` with `DATABASE_URL` set, after database schema/state preparation. This connects to PostgreSQL and checks required tables and the application-state row.
4. Confirm the production dataset is the verified real dataset, not the bundled Umoja demonstration seed. Keep an encrypted backup before migration.
5. Build the container with `docker build -t karibu-kenya:3.53 .`.
6. Deploy exactly one container with the required secrets. Confirm `/api/health` reports `ok: true` and PostgreSQL storage `ready: true`.
7. Test registration, verification email delivery, login/logout, password reset, seller listing creation, image upload, search, messaging/contact, moderation and admin access using dedicated test accounts.
8. Verify backups and perform a restore drill before inviting public users.

## Commands

```bash
npm install
npm run check:production-readiness
npm run check:postgres-readiness
npm run test:production-readiness
docker build -t karibu-kenya:3.53 .
```

The environment preflight does not connect to the database or email provider. The PostgreSQL check does not prove all application routes work against a live database. Do not interpret either as a launch approval.

## Still required before public launch

- Choose hosting and a domain; configure HTTPS and DNS.
- Configure a real transactional email provider and verify delivery and webhook signature validation.
- Migrate the verified real dataset and prove backup/restore.
- Perform live PostgreSQL end-to-end testing and load/security testing.
- Implement shared rate limiting before any multi-instance design; current in-memory throttles are per-process.
- Complete Kenya privacy, consumer, marketplace, content moderation and terms/policy reviews.
- Complete native Android packaging/signing if a Play Store APK/AAB is required.
