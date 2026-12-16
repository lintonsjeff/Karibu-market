# Authentication cutover status — v3.38

## Migrated to normalized PostgreSQL when DATABASE_URL is configured

- `GET /api/auth/me`: normalized session/user lookup.
- `POST /api/auth/logout`: normalized session revocation.
- `POST /api/auth/login`: normalized user lookup and session creation.
- `POST /api/auth/register`: normalized user plus verification-token creation in one transaction.
- `POST /api/auth/verify-email`: normalized token consumption plus email verification in one transaction.
- `POST /api/auth/resend-verification`: normalized verification-token replacement.

The JSONB application snapshot is still maintained because most marketplace APIs and several account flows remain on the compatibility model. It is not yet a full relational cutover.

## Still on compatibility JSON account state

- Password recovery and reset.
- Administrator bootstrap and account administration.
- Most protected API handlers and account audit workflows.

## Validation limits

Repository and HTTP contract tests use mocked PostgreSQL clients. A live PostgreSQL integration test, deployment configuration review, backup/restore drill, and production security review remain required before launch.
