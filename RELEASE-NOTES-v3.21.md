# Karibu Kenya v3.21

Authentication and security baseline update.

- Added HttpOnly SameSite session cookies for browser authentication.
- Removed new browser sessions from localStorage; retained temporary compatibility for existing Bearer-token sessions.
- Added logout cookie invalidation.
- Added process-local login throttling (8 failures / 15 minutes per IP and email).
- Rejected cross-origin state-changing requests and removed wildcard CORS headers.
- Added baseline security headers and no-store API responses.
- Updated service-worker cache version.
- Preserved existing marketplace screens, API routes and data collections.

See `SECURITY-BASELINE-v3.21.md` for test results and outstanding production requirements.
