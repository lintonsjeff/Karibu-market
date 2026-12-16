# Karibu Kenya v3.40 release notes

## Administrator account migration

- Administrator user listing reads normalized PostgreSQL user records when PostgreSQL mode is active, including search and account-status filters.
- Administrator account-audit view reads normalized PostgreSQL audit events.
- Suspension/reactivation updates PostgreSQL `users` and its `legacy_payload` in one transaction.
- Suspension revokes all active PostgreSQL sessions for the affected account.
- Account status changes and their audit events are written atomically.
- The last active administrator cannot be suspended; the invariant is checked inside the transaction.
- JSON-only operation remains supported.

## Validation

- Added `npm run test:postgres-admin` for administrator list, audit, status, session-revocation and last-admin contract coverage.
- Updated account transaction mocks for the strengthened row-locking status transition.
- All authentication, security, account, relational projection, runtime-store and store-validation tests passed.
- PostgreSQL tests are mocked; no live PostgreSQL integration test was run.
