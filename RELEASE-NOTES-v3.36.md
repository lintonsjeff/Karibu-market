# Karibu Kenya v3.36.0

## PostgreSQL logout endpoint
- `POST /api/auth/logout` now revokes the hashed session token through the normalized PostgreSQL session repository when PostgreSQL mode is active.
- The compatibility JSONB snapshot is also updated so the existing relational projection remains synchronized.
- JSON-only development mode retains the existing logout path.
- Added a focused contract test for token hashing, repository revocation and empty-token handling.

## Cutover status
This does not complete authentication migration. Registration, login, email verification, password reset and most protected API routes still use the legacy in-memory/JSON-backed account flow. Live PostgreSQL integration testing remains outstanding.
