# Karibu Kenya v3.43

## PostgreSQL request authentication boundary

- Added request-scoped authentication hydration backed by the normalized PostgreSQL session/user repository.
- All API route handlers now receive a fresh authenticated user context before executing when PostgreSQL mode is enabled.
- Existing synchronous `currentUser()` and `requireUser()` consumers use the hydrated identity, so current role and account status are applied across protected marketplace routes.
- Invalid, expired, revoked, unverified and suspended sessions fail closed; no stale JSON session fallback is allowed in PostgreSQL mode.
- PostgreSQL lookup errors propagate rather than silently downgrading authentication.
- JSON-only deployments retain their legacy session resolver.
- Added focused tests for fail-closed behavior, identity freshness, legacy compatibility and database error propagation.

## Validation boundary

Mocked repository and request-context tests do not replace a live PostgreSQL integration test. Most marketplace business data still uses the transitional JSONB runtime state; this release does not claim full relational data migration or production readiness.
