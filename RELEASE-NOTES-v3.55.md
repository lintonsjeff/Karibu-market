# Karibu Kenya v3.55

- Runtime `/api/health` and `/api/ready` now report the package version dynamically instead of a stale hard-coded release number.
- Updated the service-worker cache namespace for v3.55 to ensure clients refresh the app shell.
- Strengthened `npm run check:deployment` to verify Node.js requirements, release-version consistency, PWA cache version, health endpoints and Docker readiness checks.
- Added a provider-neutral deployment runbook with explicit remaining production prerequisites.
- No hosting provider, domain, production database or email provider was selected or configured in this release.
