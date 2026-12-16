# Authentication cutover status — v3.39

## PostgreSQL-backed routes / operations

- `GET /api/auth/me` — normalized PostgreSQL session/user lookup.
- `POST /api/auth/logout` — normalized PostgreSQL session revocation.
- `POST /api/auth/login` — normalized PostgreSQL user lookup and session creation.
- `POST /api/auth/register` — transactional normalized user and email-verification-token creation.
- `POST /api/auth/verify-email` — transactional token consumption and email verification.
- `POST /api/auth/resend-verification` — normalized account lookup and token replacement.
- `POST /api/auth/forgot-password` — normalized account lookup and hashed reset-token storage.
- `POST /api/auth/reset-password` — transactional reset-token consumption, credential update, and PostgreSQL session revocation.

## Still outstanding

- Admin account listing/actions and other protected account operations need a full PostgreSQL audit and migration.
- JSONB remains the runtime snapshot/source for the wider marketplace; relational tables are normalized projections for the migrated account paths.
- Live PostgreSQL integration, migration/restore rehearsal, production email delivery, and deployment configuration remain outstanding.
- Do not treat the application as production-ready until those checks are completed.
