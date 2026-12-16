# Karibu Kenya v3.57

## Record-level PostgreSQL projection audit

- Expanded `npm run check:postgres-projection` from count-only checks to read-only comparison of IDs and projected field values for users, businesses, listings and sessions.
- Checks preserved legacy payloads as well as normalized columns.
- Reports counts of missing, unexpected and differing records without printing user records, credentials or payloads.
- Reports the source-state revision and explicitly documents concurrency and staged-cutover limitations.
- Added regression coverage for matching data, field drift, missing state and invalid authoritative collections.

## Operational caution

Run the audit during a maintenance window or otherwise quiesce application writes. The check performs several read queries and is not a single transactionally consistent snapshot under the default READ COMMITTED isolation level. JSONB remains authoritative; this audit does not switch marketplace reads or writes to normalized tables. Live PostgreSQL integration testing remains outstanding.
