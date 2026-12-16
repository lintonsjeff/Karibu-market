# Karibu Kenya v3.38

## PostgreSQL account registration and verification

- Registration creates a normalized PostgreSQL user and verification token in a database transaction when `DATABASE_URL` is configured.
- Email verification consumes a valid, unexpired token and marks the account verified in a transaction.
- Resending verification replaces the existing normalized token.
- Failed verification-email delivery removes the pending unverified account and its token.
- The JSON compatibility snapshot remains maintained for the existing application routes.
- JSON-only installations retain their existing registration and verification path.
- The runtime store now exposes a transaction bridge for repository operations.

## Remaining migration work

Password recovery/reset, admin account operations, and most protected account handlers still use compatibility JSON state. PostgreSQL tests are mocked; live database integration remains outstanding.
