# Karibu Kenya v3.56 — deployment preflight and release consistency

This release aligns runtime health reporting with the package release version, refreshes the PWA cache namespace, and strengthens the deployment preflight. It does **not** deploy the application or certify it for public launch.

## Before choosing a host

- Keep the first deployment to one application instance. The PostgreSQL runtime uses a session-level advisory lock; a second instance sharing the same database will not start normally.
- Plan for managed PostgreSQL with automated backups and a tested restore process.
- The marketplace's broad runtime state still uses a JSONB state document; normalized tables are partial projections, not yet the authoritative write model for every feature.
- The Android experience remains a browser-installable PWA, not a signed native APK/AAB.

## Release checks

```bash
npm install
npm run verify:release
npm run check:deployment
npm run check:postgres-readiness
```

`check:deployment` checks required production environment settings, Node.js version requirements, release-version consistency, PWA cache version, health endpoints, Docker health-check configuration, and flags the single-instance limitation. A non-zero exit means a required check failed. A warning still requires attention before scaling.

## Production configuration still required

Set secrets in the chosen hosting provider rather than committing them:

- `NODE_ENV=production`
- `PORT` (provided by host; defaults to 8080)
- `KARIBU_PUBLIC_URL` (final HTTPS domain)
- `DATABASE_URL` (managed PostgreSQL)
- `PGSSL=true` and `PGSSL_REJECT_UNAUTHORIZED=true`
- `KARIBU_EMAIL_WEBHOOK_URL`, `KARIBU_EMAIL_WEBHOOK_SECRET`, and verified `KARIBU_EMAIL_FROM`

Use `KARIBU_ADMIN_BOOTSTRAP_SECRET` only for first-admin setup and remove it immediately afterwards. Never enable `KARIBU_ALLOW_DEMO_SEED` in production.

## Deployment sequence after provider selection

1. Create the production database and retain its connection details as a secret.
2. Back up and verify the intended real dataset; do not deploy the bundled demo seed as production content. For PostgreSQL runtime state, run `npm run backup:postgres` and securely copy the checksummed snapshot off-host. Use the v3.56 restore command only for an empty rehearsal/target database; it is not a full database backup.
3. Apply the documented schema/state migration and run `npm run check:postgres-readiness` against the real database.
4. Configure the verified email sender and webhook endpoint; test signature validation and delivery.
5. Build with `docker build -t karibu-kenya:3.56 .` or deploy the Node.js 20+ source package.
6. Deploy one instance, then check `/api/health` and `/api/ready`.
7. Test registration, email verification, login/logout, password reset, listings, images, discovery, contact flows, moderation and admin access with test accounts.
8. Verify automated backups and complete a restore drill before public onboarding.

## Not yet complete

Hosting provider, domain/DNS, HTTPS certificate, production database, transactional email account, real-data migration, live end-to-end tests, security/load review, Kenya privacy/consumer/marketplace policy review, and native Android signing remain outstanding. This runbook is preparation, not evidence of a live deployment.

## Backup and restore command

```bash
npm run backup:postgres
# In a separate empty rehearsal database only:
npm run restore:postgres -- backups/<snapshot-name>.json --confirm-empty-database
```

The snapshot is not a physical PostgreSQL backup and is not encrypted by the app. Use provider-native automated backups/PITR and secure off-host storage.
