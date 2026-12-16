# Authentication cutover status — v3.31

The asynchronous adapter in `db/account-auth-adapter.js` calls the account repository's `findActiveSessionUser()` and maps its row into the user object shape expected by the existing route handlers. Relational values are authoritative; arbitrary legacy payload fields are retained for compatibility.

The adapter is intentionally not wired into `server.js` yet. `currentUser()` and `requireUser()` are synchronous and many handlers rely on them. Safe cutover requires converting every protected route call site to await an asynchronous resolver, then migrating login, logout, registration, email verification, password reset, and administrative account actions together. Until that coordinated work is complete, the JSON-backed account/session collections remain the active HTTP authentication path.

The adapter tests use a controlled repository stub. They validate mapping behavior, not PostgreSQL connectivity or SQL execution.
