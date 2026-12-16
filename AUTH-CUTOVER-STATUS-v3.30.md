# Authentication cutover status — v3.30

## Current live request path
1. `route()` dispatches HTTP requests.
2. `currentUser(req)` extracts a Bearer token or the `karibu_session` cookie.
3. The token is SHA-256 hashed and looked up in `db.sessions`.
4. The associated account is looked up in `db.users`; suspended accounts are rejected.
5. `requireUser()` and many route handlers rely on this synchronous result.

## Why the relational cutover is not a one-line change
The current code has a synchronous request identity API used throughout the route handlers. The PostgreSQL account repository is asynchronous. Converting the identity API therefore requires a deliberate migration of protected handlers and their helper functions, including nested ownership/staff checks. A partial conversion could create inconsistent authorization or let routes operate on stale account/session state.

## Safe next migration sequence
- Introduce an asynchronous authentication boundary with explicit request-scoped user resolution.
- Migrate shared authorization helpers and route groups in controlled batches.
- Make login, registration, verification, password reset, logout and administrator status changes use the same relational account/session source.
- Ensure account/session writes and audit events are transactionally consistent.
- Add integration tests against a real PostgreSQL instance, including concurrent login/logout/reset and account suspension.
- Only then disable the legacy JSON account/session authority.

## Current limitations
- Authentication routes still read and write `db.users`, `db.sessions`, `db.emailVerifications`, and `db.passwordResets`.
- The normalized account repository remains a tested foundation, not the live auth path.
- Existing PostgreSQL runtime mode still persists the full application state as JSONB and synchronizes relational projections.
- No live PostgreSQL service was available for this release's validation.
