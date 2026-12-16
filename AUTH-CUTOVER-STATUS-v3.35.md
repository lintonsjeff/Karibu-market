# Authentication cutover status — v3.35

- `GET /api/auth/me`: PostgreSQL-backed session/user lookup when `DATABASE_URL` is enabled.
- Token handling: SHA-256 hash before relational lookup; Bearer token takes precedence over cookie, matching the existing request authenticator.
- Eligibility: session unexpired; account active; email verified.
- JSON-only development mode: retains legacy lookup.
- Not migrated: registration, login, logout, email verification, password reset, admin account changes, and all other protected routes.
- Important: relational account/session rows are currently projections of the JSON runtime snapshot. This release does not claim PostgreSQL is yet the authoritative authentication write path.
- Verification: mocked repository/adapter contract tests only; live PostgreSQL verification remains outstanding.
