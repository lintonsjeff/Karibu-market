# Authentication cutover status — v3.43

## Completed
- PostgreSQL-backed `/api/auth/me` and logout.
- PostgreSQL-backed registration, email verification, login, password reset and administrator account operations as documented by prior release notes.
- Request-scoped PostgreSQL identity hydration before API route handling.
- Existing `currentUser()` / `requireUser()` checks now use the authoritative request identity in PostgreSQL mode.
- Invalid or unavailable PostgreSQL identity cannot fall back to stale JSON session state.

## Remaining
- Live PostgreSQL integration tests against a real database and schema.
- Review and migrate remaining account/bootstrap edge cases and account-related side effects.
- Move marketplace entity reads/writes from transitional JSONB state into normalized repositories.
- Production rate limiting/shared session controls, operational monitoring, backups, deployment and end-to-end testing.

## Important
The app remains a single-instance transitional JSONB runtime for much of its marketplace state. Mocked tests do not establish live database readiness. Do not claim production readiness or horizontal scalability.
