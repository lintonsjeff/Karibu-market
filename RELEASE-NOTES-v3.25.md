# Karibu Kenya v3.25.0 — Core relational projection

## Added
- A loss-preserving mapper from the v3.24 PostgreSQL JSONB application state to normalized `users`, `businesses`, `listings`, and `user_sessions` tables.
- A transactional, repeatable projection command: `npm run project:postgres`.
- User password salt persistence in the relational schema, matching the current scrypt authentication format.
- Query indexes for normalized user, business, listing, and session access patterns.
- Validation that rejects malformed user records before any relational writes.

## Important architecture status
The JSONB `karibu_app_state` document remains authoritative. This release creates and refreshes relational projections for core records, but the HTTP API still reads and writes the JSONB state. The relational tables are not yet the live source of truth. This is an intentional migration stage to avoid silently changing authentication or marketplace behavior.

## Run
1. Configure `DATABASE_URL` for the same PostgreSQL database used by v3.24.
2. Run `npm run start` once if the database has not yet been initialized and imported.
3. Run `npm run project:postgres` to project core records into relational tables.
4. Review the reported counts and database constraints before proceeding.

The projection command is transactional and can be rerun. It does not delete relational records that are absent from the JSONB source; review stale rows separately before any cleanup.

## Validation
Run `npm run test:relational-projection`, `npm run test:runtime-store`, `npm run validate:store`, `npm run test:security`, and JavaScript syntax checks.

A live PostgreSQL instance is required to validate SQL execution and production performance. The local test suite validates mapping logic, not a live database connection.
