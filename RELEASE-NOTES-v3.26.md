# Karibu Kenya v3.26.0 — Live relational synchronization

## Added
- PostgreSQL runtime startup applies the idempotent `db/schema.sql` before loading application state.
- Existing JSONB state is projected into normalized users, businesses, listings, and sessions at startup.
- Every PostgreSQL state save updates the JSONB state and the normalized core tables in one transaction.
- Projection synchronization removes stale rows, including revoked sessions and deleted core records.
- Added a dedicated synchronization module and expanded mocked runtime-store tests.

## Data integrity and compatibility
- The JSONB `karibu_app_state` document remains the authoritative source of truth.
- Existing HTTP routes continue to use the current in-memory state model; this release does not yet switch API reads to relational tables.
- Other application collections remain stored in the JSONB document and are preserved.
- Normalized rows retain each original record in `legacy_payload` to avoid losing fields during the staged transition.
- If relational synchronization fails, the enclosing PostgreSQL transaction rolls back both the JSONB update and relational changes; the API write is not reported as successful.

## Validation
- Mocked runtime-store tests cover initial synchronization, updates, and stale-row cleanup.
- Static checks and existing store, security, and projection tests are run for this release.
- No live PostgreSQL server or production credentials were available in this build environment. A real PostgreSQL integration test is still required before deploying database mode.

## Next stage
Move account/authentication reads and writes to a dedicated relational repository, with compatibility checks and a controlled cutover. Do not remove JSONB until all application domains have been migrated and verified.
