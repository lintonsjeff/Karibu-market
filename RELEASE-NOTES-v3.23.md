# Karibu Kenya v3.23 — PostgreSQL migration safety

- Added offline JSON data preflight and fingerprinting.
- Added duplicate-ID checks before migration.
- PostgreSQL import now refuses to overwrite existing records and rolls back on conflicts.
- Added import manifest/fingerprint protection against accidentally importing the same source twice.
- Preserved JSON source files and existing local JSON runtime.
- Updated app health version and service-worker cache.

**Not a live PostgreSQL cutover.** Runtime storage remains JSON-backed. A full asynchronous repository refactor and real-database integration tests are still required.
