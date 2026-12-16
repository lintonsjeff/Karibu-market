# Authentication and account cutover status — v3.42

## PostgreSQL-backed account operations

- Login, registration, email verification, verification resend, password recovery/reset, session identity/logout and administrator account listing/status/role/audit operations use normalized PostgreSQL account tables when PostgreSQL mode is enabled.
- Administrator role and status changes now hydrate the full normalized account row into the legacy runtime snapshot mirror, preserving marketplace profile fields and avoiding partial account records.
- Account role audit details use the authoritative PostgreSQL pre-change role.

## Still outstanding

- The broader marketplace remains backed by the JSONB runtime snapshot; normalized businesses/listings/sessions are staged projections rather than a complete relational cutover.
- `requireUser` and most protected marketplace handlers still consume the runtime snapshot session/user mirror.
- Live PostgreSQL integration tests, migration/restore rehearsal, production email delivery, deployment configuration and monitoring remain outstanding.
- Android packaging/signing, Play Store preparation, website hosting/domain, backups and privacy/legal launch checks remain outstanding.
- Do not treat the application as production-ready until these checks are completed.
