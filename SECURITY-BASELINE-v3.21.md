# Karibu Kenya v3.21 — Authentication and security baseline

## Implemented in this release

- Browser sign-in and registration now issue an `HttpOnly`, `SameSite=Lax` session cookie. The raw session token is no longer returned in the JSON response or stored by the updated frontend in `localStorage`.
- Cookies are marked `Secure` when the request is served over TLS directly or the trusted hosting proxy supplies `X-Forwarded-Proto: https`.
- Existing Bearer-token sessions remain accepted by the server for a transition period. The frontend also retains a legacy local-storage token only to allow existing sessions to continue until the user signs in again.
- Logout invalidates the current session and expires the browser cookie.
- Login attempts are limited to eight failures per source IP and email address in a 15-minute window.
- State-changing requests with a supplied `Origin` header are rejected unless the origin host matches the request host. Same-origin browser requests are supported; wildcard CORS response headers have been removed.
- API responses are marked `Cache-Control: no-store`.
- Security headers include `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` and a restrictive `Permissions-Policy`. HSTS is sent when HTTPS is detected.
- Frontend API requests explicitly use same-origin credentials.
- The service-worker cache version was advanced to v3.21 so clients refresh the updated application shell.

## Verification performed

- `node --check server.js`
- `node --check app.js`
- `node --check public/app.js`
- `node --check public/sw.js`
- `npm run validate:store` (74 array collections; no non-array collections)
- HTTP health endpoint returns v3.21.0.
- Registration issues an HttpOnly session cookie; `/api/auth/me` recognises it.
- Logout expires the cookie and `/api/auth/me` returns a null user.
- Cross-origin state-changing request is rejected with HTTP 403.
- Wildcard CORS header is absent.
- The ninth failed login attempt in the test window is rejected with HTTP 429.

## Important remaining production work

This is a security improvement, not a complete security certification or public-launch approval.

- The current application still uses JSON-file persistence. PostgreSQL runtime integration and concurrent-write safety remain outstanding.
- Login throttling is process-local. A multi-instance production deployment must use a shared limiter such as Redis and should also apply edge-level abuse protection.
- HTTPS must be enabled at the production host. Configure the proxy so `X-Forwarded-Proto` is trustworthy and cannot be supplied directly by untrusted clients.
- Email verification, password reset, account recovery, MFA for administrators, and formal admin provisioning are not implemented by this release.
- Legacy Bearer authentication remains enabled temporarily; remove it after the migration window and clients have been confirmed.
- A full authorization review, dependency audit, penetration test, backup/restore drill, privacy review and real-device regression test are still required.
- The bundled JSON store contains sample records. Do not publish them as real businesses, products, events or advertisements.

## Deployment notes

- Serve the website and `/api` from the same HTTPS origin for the current cookie-based session design.
- Do not set permissive CORS headers at a reverse proxy in front of this application.
- Configure a stable persistent volume for `data/store.json` until the PostgreSQL cutover is complete.
- Back up the data file securely before every deployment and never commit production user data or secrets to Git.
