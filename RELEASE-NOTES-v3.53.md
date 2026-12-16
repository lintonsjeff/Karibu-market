# Karibu Kenya v3.53 — deployment operations

## Changes

- Added `/api/health` as a lightweight liveness endpoint. It confirms the Node.js process is serving requests without requiring a database round-trip.
- Added `/api/ready` as a readiness endpoint. It checks the active storage backend and returns HTTP 503 when PostgreSQL is not ready.
- Added a Docker `HEALTHCHECK` that polls `/api/ready` using the Node.js runtime already present in the image.
- Hardened SIGTERM/SIGINT handling: shutdown is idempotent, stops accepting new connections, closes idle connections, closes the PostgreSQL pool, and has a bounded forced-connection-close fallback.
- Added `npm run check:deployment` and `npm run test:deployment-operations`.

## Validation

The automated checks verify endpoint contracts, Docker health-check configuration and shutdown wiring. These source-level checks do not replace a live PostgreSQL test, container build, deployment, or real-host health-check verification.

## Important limits

- No hosting provider or domain has been selected, and this release is not deployed.
- Deploy one application instance only; the current PostgreSQL runtime uses a session-level advisory lock.
- Production still requires HTTPS, a real transactional email integration, a verified production dataset, database backup/restore testing, and end-to-end testing.
- The Android installable experience remains a PWA; this release does not produce a signed APK/AAB.

## Automated test results

All 20 `scripts/test-*.js` test scripts passed in the local Node.js environment. The store validator also passed (74 collections, all arrays). Several PostgreSQL repository and transaction tests use mocked database boundaries; no live PostgreSQL server was available. Docker was not available in the build environment, so an actual image build was not performed.
