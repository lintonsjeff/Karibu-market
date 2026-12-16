# Authentication cutover status — v3.37

## PostgreSQL normalized-table routes
- `GET /api/auth/me`: reads active, verified user sessions from normalized PostgreSQL tables.
- `POST /api/auth/logout`: revokes the normalized PostgreSQL session and synchronizes the compatibility snapshot.
- `POST /api/auth/login`: reads the user by normalized email and creates the session through the PostgreSQL account repository; compatibility snapshot is then saved.

## Still on compatibility JSON state
- Registration and verification-token creation/delivery.
- Email verification and resend.
- Password recovery and reset.
- Administrator bootstrap and account administration.
- Most protected API route identity and account mutation paths.

## Operational caveats
- PostgreSQL JSONB remains authoritative application state; normalized tables are a synchronized projection plus staged authentication read/write boundary.
- No live PostgreSQL integration test has been performed in this environment.
- Do not describe authentication as fully migrated or the app as production-ready.
