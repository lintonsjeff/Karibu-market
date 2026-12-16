# Karibu Kenya v3.23 — PostgreSQL migration safety

## What changed

- Added an offline JSON-store preflight (`npm run inspect:store`). It reports a SHA-256 fingerprint, collection sizes, duplicate explicit IDs, records without IDs and malformed collection entries. It does not contact PostgreSQL.
- The PostgreSQL importer now checks every collection and rejects duplicate IDs before opening a database connection.
- Imports are non-overwriting: an existing `(collection, record_id)` causes the entire transaction to roll back rather than silently replacing data.
- Each successful import records the source fingerprint and collection counts in `migration_imports`. Re-importing the exact same source is blocked.
- The importer still preserves each source record as JSONB in `legacy_records`; it does not delete or modify `data/store.json`.

## Recommended procedure

1. Stop the app so the JSON file cannot change during export.
2. Keep a separate, access-controlled copy of `data/store.json`.
3. Run `npm run validate:store`.
4. Run `npm run inspect:store`. Resolve every reported error before proceeding.
5. Provision PostgreSQL and set `DATABASE_URL` and the correct TLS settings.
6. Run `npm run migrate:postgres` once. Keep the generated `backups/store-before-postgres-*.json` file secure.
7. Compare the import's per-collection counts and total against the preflight report; inspect representative records and rehearse restore.

If an import is interrupted, the PostgreSQL transaction rolls back. If the same source was imported successfully already, the importer refuses to run it again. If a different source conflicts with existing records, it also aborts instead of overwriting. Investigate and reconcile intentionally; do not delete migration records just to force a rerun.

## Current limitation — no live cutover

The live HTTP server still uses synchronous in-memory arrays and atomic JSON-file writes. PostgreSQL is **not** the runtime database in v3.23. A production-safe runtime conversion requires replacing 149 direct `save(db)` call sites and related direct collection access with an asynchronous repository/service layer, then testing concurrent requests, rollback, session consistency and multi-instance behavior against a real PostgreSQL service. No database connection or production migration is claimed by this release.
