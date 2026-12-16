# Karibu Kenya v3.22 — Account management

## Added
- Email verification tokens: random one-time tokens stored as SHA-256 hashes, 24-hour expiry, and resend support.
- Password reset tokens: one-time hashed tokens, one-hour expiry, and revocation of all existing sessions after reset.
- Account status: active/suspended status, suspended users cannot authenticate, and suspending an account revokes its sessions.
- Administrator bootstrap: one-time first-admin promotion of an existing verified account, gated by `KARIBU_ADMIN_BOOTSTRAP_SECRET` and disabled after an admin exists.
- Admin user list, account suspension/reactivation and account audit API.
- Seller/business verification review workflow remains available through existing `/api/admin/moderation` and `/api/admin/verification/:id` routes.
- Browser flows for verification links, forgotten passwords and password reset.
- Legacy accounts without an `emailVerified` field are treated as verified during the transition to avoid locking out existing users.

## Email delivery configuration
Karibu uses a provider-neutral HTTPS email webhook. Configure:
- `KARIBU_EMAIL_WEBHOOK_URL`: HTTPS endpoint that accepts a JSON POST containing `to`, `subject`, `text`, and `from`.
- `KARIBU_EMAIL_WEBHOOK_SECRET`: optional shared secret; when set, requests include `X-Karibu-Signature` containing an HMAC-SHA256 of the exact request body.
- `KARIBU_EMAIL_FROM`: verified sender identity.
- `KARIBU_PUBLIC_URL`: public HTTPS origin used to create verification and reset links.

The webhook must return a 2xx response only after accepting the message. Production registration and recovery are unavailable until both the email webhook and public URL are configured. Do not expose provider credentials in source control.

## First administrator setup
1. Register an account using the normal customer/seller flow.
2. Verify its email.
3. Set a long random `KARIBU_ADMIN_BOOTSTRAP_SECRET` in the deployment environment.
4. POST `/api/admin/bootstrap` with `{ "email": "verified-admin@example.com", "bootstrapSecret": "..." }`.
5. Remove/unset `KARIBU_ADMIN_BOOTSTRAP_SECRET` immediately after successful bootstrap.

This endpoint is permanently closed once any admin account exists. Keep the bootstrap secret out of logs and source control.

## API additions
- `POST /api/auth/verify-email` — `{ token }`
- `POST /api/auth/resend-verification` — `{ email }`
- `POST /api/auth/forgot-password` — `{ email }`
- `POST /api/auth/reset-password` — `{ token, password }`
- `POST /api/admin/bootstrap` — first-admin bootstrap only
- `GET /api/admin/users` — admin-only user listing; optional `q` and `status` query parameters
- `PATCH /api/admin/users/:id/status` — admin-only `{ status: "active"|"suspended", reason }`
- `GET /api/admin/account-audit` — admin-only account activity history

## Important production limitations
- The current JSON store and process-local login limiter are not multi-instance safe. Do not horizontally scale until PostgreSQL runtime integration and shared rate limiting are complete.
- Configure email webhook with a trusted HTTPS provider and validate the HMAC header at the receiving endpoint.
- The account audit trail is currently stored in the JSON store; it must move to the production database during PostgreSQL cutover.
- Admin API routes are implemented; a full visual admin user-management screen remains a later interface task.
