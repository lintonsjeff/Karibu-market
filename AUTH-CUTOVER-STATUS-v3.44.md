# Authentication and data cutover status — v3.44

## PostgreSQL-backed account operations
- Registration and email verification.
- Login and request-scoped session authentication.
- Logout and session revocation.
- Password recovery/reset.
- Administrator account listing, status changes, audit retrieval and role changes.
- One-time offline administrator bootstrap.

## Still outstanding
- Live PostgreSQL integration and end-to-end tests; current repository contract tests use mocked clients.
- Most marketplace collections still use the JSONB runtime document. Normalized businesses/listings tables are projections, not yet the authoritative data path for all marketplace routes.
- Production email delivery, backup/restore rehearsal, deployment configuration, monitoring and privacy/legal launch checks.
- Website hosting/domain and independently installable Android packaging/signing/Play Store preparation.

Do not describe this release as production-ready.
