# Karibu Kenya v3.30

## Session authentication hardening
- Added one shared session-token extraction function for authenticated requests and logout.
- A valid `Authorization: Bearer <token>` header is used as the session credential.
- Missing or malformed Authorization headers no longer prevent a valid `karibu_session` cookie from authenticating the request.
- Logout uses the same token extraction rules, so cookie and Bearer sessions can both be revoked consistently.
- Updated the API health version, startup log, package version and PWA shell cache identifier.

## Validation
- `node --check server.js`
- `node --check scripts/test-account-security.js`
- `npm run test:security`
- `npm run test:account-repository`
- `npm run test:account-transactions`
- `npm run test:relational-projection`
- `npm run test:runtime-store`
- `npm run validate:store`
- ZIP integrity check

## Important scope note
The HTTP authentication routes still use the existing in-memory account/session collections, persisted through the JSON state document. The normalized PostgreSQL account repository is not yet the live authentication source. Live PostgreSQL integration testing and the full async route migration remain outstanding.
