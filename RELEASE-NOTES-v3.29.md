# Karibu Kenya v3.29.0 — Account transaction safety

## Changes
- Added a transaction wrapper to the PostgreSQL account repository when supplied a pool with `connect()`.
- Account suspension and session revocation now commit or roll back together.
- Email verification and deletion of verification tokens now commit or roll back together.
- Added an atomic password-reset repository operation: consume a valid one-time token, update the password hash and salt, and revoke all existing sessions in one transaction.
- Added transaction tests covering successful commits and rollback after a simulated database failure.

## Validation
- Account repository tests use a mocked PostgreSQL-compatible client.
- Transaction tests use a mocked pool/client and verify BEGIN/COMMIT/ROLLBACK behavior.
- Existing store, relational projection, runtime synchronization and account-security tests are run for regression coverage.

## Important deployment status
- The HTTP authentication routes still use the legacy JSON/in-memory account model. The relational repository is not yet the live authentication path.
- No live PostgreSQL server was available for integration testing.
- Do not treat this release as a completed production database cutover. Keep verified backups before deployment.
