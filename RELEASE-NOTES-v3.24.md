# Release notes — Karibu Kenya v3.24

## PostgreSQL runtime storage (transitional)
- Added a PostgreSQL runtime adapter using the existing `pg` dependency.
- Added a JSONB application-state table with transactional full-state updates and a revision counter.
- Existing JSON data seeds the database only when the PostgreSQL state row is absent. Existing database state takes precedence on subsequent starts.
- Added a non-blocking lifetime advisory lock to prevent multiple app instances from concurrently using the single-process in-memory model.
- Added serialized request handling and response deferral until queued persistence completes.
- Health endpoint reports storage mode, readiness, revision and update timestamp.
- Added TLS environment controls and a mocked runtime-store test.

## Important limitations
- This is a transitional JSONB state store, not normalized repository access.
- Exactly one app instance is supported; horizontal scaling is deliberately blocked.
- No live PostgreSQL server was available during this build, so the adapter's integration against a managed provider remains to be verified.
- Production email provider, shared rate limiting, hosting, backups/restore drills, privacy/legal review and full end-to-end testing remain before public launch.
