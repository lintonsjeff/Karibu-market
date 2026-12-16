# Karibu Kenya v3.31.0

## Changes
- Added an asynchronous PostgreSQL account-auth adapter.
- Maps normalized session-user rows to the existing API user shape.
- Gives canonical relational fields precedence over legacy JSON payload fields while preserving unrelated legacy fields.
- Rejects inactive accounts and handles empty tokens safely.
- Added focused adapter regression tests.

## Scope and limitations
- Existing HTTP routes still use the synchronous JSON-backed authentication lookup.
- This release establishes and tests the mapping boundary; it is not the PostgreSQL authentication cutover.
- Live PostgreSQL integration was not run in this environment.
