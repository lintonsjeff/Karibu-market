# Karibu Kenya v3.45

## PostgreSQL core projection audit

- Added a read-only audit for users, businesses and listings.
- Compares collection counts in `karibu_app_state.state` with normalized relational table counts.
- Reports missing runtime state and per-collection count mismatches.
- Adds `npm run check:postgres-projection` for a real database and `npm run test:postgres-projection` for the isolated contract test.
- The audit does not modify database records.

## Limitations

- Equal counts do not prove record-level or field-level equality.
- JSONB remains authoritative for marketplace data; normalized rows remain projections.
- No live PostgreSQL database was available in this build environment.
