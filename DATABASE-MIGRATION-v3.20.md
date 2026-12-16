# Karibu Kenya v3.20 — Database migration notes

## Current state
The application still reads and writes the legacy `data/store.json` via synchronous in-memory operations. This release does not claim a live PostgreSQL cutover.

## Migration staging design
`legacy_records(collection, record_id, payload)` stores every source collection record as JSONB. This deliberately preserves legacy fields and feature-specific data while the codebase is refactored. The initial normalized tables are included for the first domains to be moved: users, businesses, listings and sessions.

## Safe import procedure
1. Stop the application so no writes occur during export/import.
2. Copy `data/store.json` to a separate secure backup location.
3. Run `npm run validate:store` and resolve any non-array collection errors.
4. Provision a dedicated PostgreSQL database and a least-privilege migration account.
5. Set `DATABASE_URL` and configure TLS according to the hosting provider.
6. Run `npm run migrate:postgres` once against the target database.
7. Verify collection and record counts against the JSON source and inspect representative records.
8. Perform a restore rehearsal before approving any live cutover.

The importer uses a transaction and upserts by `(collection, record_id)`. Records without an `id` receive a deterministic identifier based on their source position and content hash. The original JSON file is never deleted or modified.

## Next engineering step
Implement an asynchronous repository/service layer. Migrate route groups incrementally from direct `db.collection` access to repository methods. Add integration tests for authorization, concurrent writes, transaction boundaries and rollback. Only then switch production traffic to PostgreSQL.

## Operational warning
The bundled `data/store.json` contains sample/demo records. Do not publish these as genuine businesses, products, events or advertisements. Production initialization must use verified data only.


## v3.22 account schema additions

The PostgreSQL schema now also defines account verification/status fields, one-time email verification tokens, one-time password reset tokens and account audit events. The live HTTP server has not yet switched to PostgreSQL; these tables are migration groundwork only.
