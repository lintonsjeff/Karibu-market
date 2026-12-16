# Karibu Kenya v3.24 — PostgreSQL runtime storage

## Enable database mode

1. Provision a PostgreSQL database (PostgreSQL 14+ recommended).
2. Install dependencies with `npm install` (the `pg` package is included).
3. Set `DATABASE_URL` in the host environment. For providers requiring TLS, set `PGSSL=true`; keep certificate verification enabled with `PGSSL_REJECT_UNAUTHORIZED=true`.
4. Start exactly one Karibu application instance against this database.
5. Check `GET /api/health`; storage should report `mode: postgres` and `ready: true`.

## First-start data behavior

- If `karibu_app_state` already contains the state row, it is loaded and the local JSON file is not used.
- If the table is empty and `data/store.json` exists, the current JSON state is copied into PostgreSQL.
- In production, startup refuses to create a fresh demo state if both the PostgreSQL state row and JSON source file are missing.
- The JSON source file is not deleted or modified by the database adapter. Preserve it as a rollback copy until backups and restore have been tested.

## Consistency and limits

- Every existing `save(db)` mutation creates a full state snapshot and writes it inside a PostgreSQL transaction. API responses wait for queued writes to finish.
- The process serializes HTTP request handling and holds a PostgreSQL advisory lock for its lifetime. A second app process using the same database cannot acquire the non-blocking lock and will fail to start. This is intentional: the current application uses direct in-memory array access, not a multi-instance repository.
- The state is stored as one JSONB document in `karibu_app_state`; the existing normalized schema and `legacy_records` import remain groundwork. This is not yet per-table SQL querying, row-level concurrency, horizontal scaling, or a substitute for a later repository refactor.
- A live PostgreSQL connection was not available for this release's test run. The included adapter test uses a mock pool. Before public launch, test against the actual managed PostgreSQL provider, verify backup/restore, load, failure recovery, and migration of real user data.

## Rollback

Stop the app, preserve the PostgreSQL database, unset `DATABASE_URL`, and restore the verified JSON backup to `data/store.json` before starting JSON mode. Do not run both modes against independently changing datasets.
