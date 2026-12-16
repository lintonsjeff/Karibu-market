# Authentication and account cutover status — v3.40

## PostgreSQL-backed routes / operations

- `GET /api/auth/me` — normalized PostgreSQL session/user lookup.
- `POST /api/auth/logout` — normalized PostgreSQL session revocation.
- `POST /api/auth/login` — normalized PostgreSQL user lookup and session creation.
- `POST /api/auth/register` — transactional normalized user and email-verification-token creation.
- `POST /api/auth/verify-email` — transactional token consumption and email verification.
- `POST /api/auth/resend-verification` — normalized account lookup and token replacement.
- `POST /api/auth/forgot-password` — normalized account lookup and hashed reset-token storage.
- `POST /api/auth/reset-password` — transactional reset-token consumption, credential update, and PostgreSQL session revocation.
- `GET /api/admin/users` — normalized PostgreSQL administrator account listing and filtering.
- `PATCH /api/admin/users/:id/status` — transactional account suspension/reactivation, session revocation on suspension, and audit event insertion.
- `GET /api/admin/account-audit` — normalized PostgreSQL account audit retrieval.

## Still outstanding

- Administrator bootstrap and role changes still use the legacy account snapshot; review and migrate these before a full relational cutover.
- Other protected account operations and the wider marketplace still use the legacy JSON runtime snapshot; relational core tables remain staged normalized projections.
- Live PostgreSQL integration tests, migration/restore rehearsal, production email delivery, and deployment configuration remain outstanding.
- Android packaging/signing, Play Store preparation, website hosting/domain, production monitoring, backups and privacy/legal launch checks remain outstanding.
- Do not treat the application as production-ready until these checks are completed.
