# Karibu Kenya v3.22

Account management and administration foundation.

- Added email verification and resend flows.
- Added one-hour password reset tokens and session revocation after password change.
- Added active/suspended account status and admin-controlled suspension/reactivation.
- Added one-time verified-account administrator bootstrap protected by a deployment secret.
- Added admin user listing and account audit endpoints with a basic admin user-management screen.
- Added browser verification and password-reset flows.
- Preserved the existing seller/business verification review workflow.
- Extended PostgreSQL schema groundwork for account verification, status, token and audit persistence.
- Added provider-neutral HTTPS email webhook configuration and `.env.example`.

## Verification
- `node --check server.js` — passed.
- `node --check public/app.js` and root `app.js` — passed.
- `npm run validate:store` — all 74 collections validated.
- `npm run test:security` — passed in a temporary isolated test copy.
- App shell, PWA manifest, verification-link route and password-reset flow tested.
- Registration, verification, login, password reset, token replay rejection, session revocation, admin bootstrap, admin user listing, account suspension and audit logging tested.
- Root and public frontend files synchronised.
- Service-worker cache advanced to v3.22.

## Remaining before public launch
- Configure a real production email webhook and verified sender.
- Complete PostgreSQL runtime integration; current server data access is still JSON-backed.
- Move login/email rate limits to shared persistent infrastructure before multi-instance deployment.
- Complete full end-to-end and deployment testing.
