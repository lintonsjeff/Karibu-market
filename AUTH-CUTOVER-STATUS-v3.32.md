# Authentication cutover status — v3.32

## Added repository operations
- `createUserWithVerificationToken()` creates a user and its email-verification token in one PostgreSQL transaction. If token creation fails, account creation rolls back.
- `createVerifiedUserSession()` inserts a session only when the referenced account is active and its email is verified. It returns `null` when the account is not eligible.

## Still not switched to PostgreSQL
The HTTP registration, login, logout, verification, password-reset and administrator routes still use the legacy JSON-backed account collections. The new repository operations are tested foundations only. Do not deploy assuming the authentication cutover is complete.

## Remaining work
1. Build and test a request-scoped asynchronous authentication boundary.
2. Migrate protected route groups and their nested ownership/staff helpers in coordinated batches.
3. Switch all account lifecycle routes to the repository and add consistent audit writes.
4. Run integration and concurrency tests against a real PostgreSQL service.
5. Verify backup/restore and deployment before removing JSON account/session authority.
