# Karibu Kenya v3.27.0 — Account repository foundation

## Added
- Added a parameterized PostgreSQL account repository for user lookup by ID and normalized email.
- Added relational active-session lookup, session creation, individual/all-session revocation, and expired-session cleanup methods.
- Added targeted session lookup indexes and a schema migration marker.
- Added isolated mocked-client tests for account repository SQL and parameter handling.

## Important integration boundary
- The account repository is a tested database access layer, but the existing HTTP authentication routes still use the legacy in-memory/JSONB-compatible state model. They have **not** been switched to asynchronous relational reads/writes in this release.
- This avoids a partial authentication cutover that could make account state inconsistent across login, password reset, email verification, admin suspension, and logout.
- JSONB remains the authoritative application state. Relational records continue to be synchronized projections.
- The repository requires a PostgreSQL-compatible client supplied by the application; no live PostgreSQL server was available for integration testing.

## Validation
- `npm run test:account-repository`
- `npm run test:relational-projection`
- `npm run test:runtime-store`
- `npm run validate:store`
- `npm run test:security`
- Node syntax checks and ZIP integrity check.

## Next stage
Convert the full authentication lifecycle to asynchronous repository operations as one coordinated change, including login, registration, current-session lookup, logout, password reset, email verification, account suspension and session revocation. Keep legacy JSON data import/export until the cutover is verified against a real PostgreSQL database.
