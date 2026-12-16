# Karibu Kenya v3.39

## PostgreSQL password recovery and reset

- Password recovery now looks up the account in the normalized PostgreSQL users table when `DATABASE_URL` is configured.
- Reset tokens are stored as hashes in `password_reset_tokens`; replacing a token removes the previous token in a transaction and only active accounts receive a token.
- Failed email delivery removes the newly created reset token.
- Password reset consumes the token, updates the password hash and salt, records `passwordChangedAt` in the legacy payload, and revokes every PostgreSQL session in one transaction.
- JSON-only mode retains its existing password recovery/reset behaviour.

## Validation

The PostgreSQL password-reset contract tests use mocked PostgreSQL clients. They verify transaction boundaries, token replacement, password update, session revocation, and rollback. A live PostgreSQL integration test has not been run.
