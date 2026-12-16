# Karibu Kenya v3.35.0

## PostgreSQL-backed `/api/auth/me` identity lookup

- In PostgreSQL mode, `GET /api/auth/me` now authenticates through the normalized `user_sessions` and `users` tables.
- Bearer tokens and session cookies are SHA-256 hashed before lookup; only unexpired sessions for active, email-verified accounts resolve.
- Added a read-only query bridge to the runtime store for staged repository use.
- JSON-only mode retains the existing legacy identity lookup.

## Scope and limitations

This is a deliberately narrow first HTTP endpoint cutover. All other protected routes and account mutation endpoints still use the legacy in-memory account/session collections. Because login and registration have not yet been moved to normalized PostgreSQL writes, the `/api/auth/me` endpoint relies on the existing relational projection being current. Live PostgreSQL end-to-end tests have not been run in this environment.
