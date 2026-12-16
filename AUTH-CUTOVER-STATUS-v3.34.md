# Authentication cutover status — v3.34

## Completed in this release
- Relational session lookup requires an active account with a verified email.
- The adapter independently rejects unverified and unspecified verification state.
- Verified-only session creation and verified-only session resolution now follow the same rule.

## Not completed
- `server.js` HTTP routes still use synchronous JSON-backed `currentUser()` and `requireUser()` helpers.
- Registration, login, logout, verification, password reset, and admin routes have not been cut over to PostgreSQL.
- No live PostgreSQL server was available for integration tests.

## Next work
Migrate authentication lifecycle routes and protected API handlers as a coordinated asynchronous change, then run route-level tests and live PostgreSQL concurrency/restore tests before removing JSON account/session authority.
