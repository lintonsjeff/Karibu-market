# Authentication cutover status — v3.33

## Added request-scoped authentication boundary
- `db/request-authenticator.js` extracts a Bearer token or the configured session cookie, hashes the raw token with SHA-256, and delegates asynchronous session/user resolution to the account-auth adapter.
- The helper has no process-wide user cache. Every call performs a fresh adapter lookup, allowing account suspension and session revocation to take effect on subsequent requests when the PostgreSQL adapter is used.
- Bearer credentials take precedence when a valid Bearer header is supplied; otherwise the session cookie is used, matching the current server's token selection behavior.
- `scripts/test-request-authenticator.js` covers cookie decoding, Bearer precedence, token hashing, asynchronous lookup, invalid sessions, and configuration validation.

## Important limitation
This is a tested migration component, not a completed route cutover. The current `server.js` route handlers still call the synchronous JSON-backed `currentUser()` / `requireUser()` helpers. Do not deploy this release as if PostgreSQL is already authoritative for HTTP authentication. No live PostgreSQL service was available for integration testing.

## Next steps
1. Introduce a request-scoped user context into the HTTP router without changing protected route behavior.
2. Convert shared ownership/staff authorization helpers and protected route groups to asynchronous authentication.
3. Migrate registration, login, logout, email verification, password reset, and administrator account operations as one coordinated lifecycle.
4. Run route-level, concurrency, migration, backup/restore, and live PostgreSQL integration tests before removing JSON account/session authority.
