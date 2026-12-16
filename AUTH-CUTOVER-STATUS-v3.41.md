# Authentication and account cutover status — v3.41

## PostgreSQL-backed routes / operations

- Authentication identity, logout, login, registration, email verification, resend verification, password recovery and reset.
- Administrator account listing, status changes, audit retrieval and role changes.
- One-time offline administrator bootstrap command for first deployment.

## Still outstanding

- Other protected account operations and the wider marketplace still use the legacy JSON runtime snapshot; normalized relational tables remain staged projections for much of the product.
- Live PostgreSQL integration tests, migration/restore rehearsal, production email delivery, and deployment configuration remain outstanding.
- Android packaging/signing, Play Store preparation, website hosting/domain, production monitoring, backups and privacy/legal launch checks remain outstanding.
- Do not treat the application as production-ready until these checks are completed.
