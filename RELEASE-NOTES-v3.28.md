# Karibu Kenya v3.28.0 — Account lifecycle repository foundation

## Added
- Parameterized relational user upsert with normalized email handling.
- Account activation/suspension update operation; suspension revokes relational sessions.
- Email verification update operation and verification-token cleanup.
- Create and consume one-time email-verification and password-reset tokens.
- Account audit event persistence.
- Existing user lookup, active-session lookup, session creation/revocation and expiry cleanup retained.
- Expanded mocked repository tests covering the account lifecycle SQL boundary.

## Compatibility and safety
- Existing HTTP authentication routes still use the legacy in-memory JSON state. This release does **not** claim that registration, login, verification, password reset, logout or admin suspension have switched to relational reads/writes.
- PostgreSQL normalized tables continue to be synchronized from the authoritative `karibu_app_state` JSONB document.
- The new repository methods are a staged migration boundary; do not call them alongside legacy routes as an independent source of truth until the coordinated cutover is implemented.
- Real PostgreSQL integration testing remains outstanding.

## Validation
- Node syntax checks and all existing store, security, projection, sync and repository tests are run for this release.
- Repository and runtime database tests use mocked PostgreSQL clients; they do not substitute for a live PostgreSQL integration test.
