# Karibu Kenya v3.37

## PostgreSQL-backed login

- When `DATABASE_URL` is configured, login now retrieves the account by normalized email from the PostgreSQL `users` table rather than relying on the in-memory JSON account list.
- Password verification, suspended-account rejection and verified-email enforcement remain in place.
- Successful PostgreSQL-mode login creates a session in the normalized `user_sessions` table and updates the compatibility JSONB snapshot so the relational projection remains synchronized.
- JSON-only installations retain the previous login path.

## Validation and limitations

- PostgreSQL repository and route security tests are mocked/isolated; no live PostgreSQL server was available for integration testing.
- Registration, email verification/resend, password recovery/reset, administrator account changes and most protected API handlers still use the compatibility JSON account model.
- JSONB remains authoritative for general application state. This is a staged authentication cutover, not production-launch approval.
