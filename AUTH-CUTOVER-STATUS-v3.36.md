# Authentication cutover status — v3.36

Migrated PostgreSQL-backed endpoints: `GET /api/auth/me` and `POST /api/auth/logout`.

`GET /api/auth/me` resolves a hashed token against active, verified, unexpired relational sessions. `POST /api/auth/logout` revokes the same token in `user_sessions` and persists the compatibility snapshot.

Not yet migrated: registration, login, email verification and resend, password recovery/reset, administrator account operations, and the many protected handlers still using synchronous `currentUser()` / `requireUser()`. JSONB remains the runtime application-state authority. PostgreSQL behavior has only mocked-contract coverage in this environment; run against a real PostgreSQL instance before production use.
