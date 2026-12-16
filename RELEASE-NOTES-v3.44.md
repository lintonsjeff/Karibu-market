# Karibu Kenya v3.44

## PostgreSQL deployment readiness preflight

- Added a read-only PostgreSQL readiness inspector for required runtime, account, session, verification-token, audit and core marketplace tables.
- Confirms the singleton `karibu_app_state` row exists and reports its revision/update timestamp.
- Added `npm run check:postgres-readiness`; requires `DATABASE_URL`, emits a JSON report and returns a failing exit status when required schema/state is missing.
- Added mocked-client contract tests for complete and incomplete schema states.
- The checker does not write to the database and does not constitute live application integration testing.
- Most marketplace collections still use the transitional JSONB runtime document; normalized relational repositories are not yet authoritative for all marketplace data.
