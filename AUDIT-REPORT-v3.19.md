# Karibu Kenya v3.19 — Technical Audit Report

**Audit baseline:** v3.18 ZIP supplied in this conversation  
**Audit checkpoint:** v3.19.0  
**Date:** 9 December 2026  
**Scope:** Static source review, Node.js syntax checks, local runtime smoke tests, PWA asset checks and initial production-readiness assessment.

## Executive summary

Karibu Kenya has a substantial existing marketplace implementation: a Node.js HTTP backend, browser frontend, account registration and login, seller/business workflows, customer features, community functions, jobs, transport discovery, and a PWA installation foundation. The application starts successfully in a local test environment and serves its main static assets.

**It is not yet ready for public production launch.** The largest blockers are persistent multi-user data storage, account security hardening, administrator provisioning, operational email flows, production hosting and end-to-end testing.

This v3.19 package is an **audit checkpoint**, not a claim that those production blockers have been fixed. Existing application behaviour has intentionally not been redesigned in this checkpoint.

## 1. What was inspected

- `server.js` — Node.js HTTP server, API routes, authentication, authorization, storage and static file delivery.
- `app.js` and `public/app.js` — browser application logic and API client.
- `index.html` and `public/index.html` — application page and PWA registration.
- `style.css` and `public/style.css` — responsive interface styling.
- `public/manifest.webmanifest` — install metadata and icons.
- `public/sw.js` — service worker and offline app-shell caching.
- `package.json` and `README.md` — runtime requirements and project documentation.

## 2. Confirmed working checks

| Check | Result | Evidence |
|---|---|---|
| `node --check server.js` | PASS | No JavaScript syntax error |
| `node --check app.js` | PASS | No JavaScript syntax error |
| Root/public frontend copies | PASS | `app.js`, `style.css`, and `index.html` copies match byte-for-byte |
| Local server startup | PASS | Server started on a test port |
| `GET /api/health` | PASS | Returned HTTP 200 and application version |
| `GET /` | PASS | Returned HTTP 200 and HTML |
| CSS and JS assets | PASS | Returned HTTP 200 with expected content types |
| PWA manifest and service worker | PASS | Both returned HTTP 200 |
| App icons | PASS | 192px and 512px PNG assets returned HTTP 200 |
| `GET /api/bootstrap` | PASS | Returned expected public collections |
| Registration smoke test | PASS | Created a test customer account and returned a token |
| Admin endpoint unauthenticated | PASS | Returned HTTP 401 |
| ZIP integrity | PASS | Source archive extracted successfully |

The bootstrap smoke test showed that the supplied project seeds three sample businesses, three sample listings, one reel, one event, one community post and one advertisement when no data file exists.

## 3. Production blockers and risks

### P0 — Must resolve before public launch

1. **JSON file persistence is not production-grade.** `server.js` stores all records in `data/store.json` and performs synchronous whole-file writes. Concurrent writes can overwrite one another, large files will become slow, and this does not provide relational transactions or safe horizontal scaling.
2. **Potential destructive recovery behaviour.** The current `load()` catches any read or JSON parse error and creates/saves seed data. A malformed or unreadable existing data file could therefore be replaced by seed data instead of being preserved for recovery. Replace this with explicit first-run initialization, validation, backups and fail-closed recovery.
3. **Public CORS policy is unrestricted.** JSON responses and preflight responses use `Access-Control-Allow-Origin: *`. Production should allow only configured Karibu origins and the intended Android WebView origin if applicable.
4. **Bearer token is stored in `localStorage`.** The frontend reads/writes `karibu_token` in local storage and sends it as an Authorization bearer token. This increases the impact of any successful script injection. Evaluate a secure, HttpOnly, SameSite cookie session model for the website and a carefully designed native token strategy for the Android package.
5. **No visible login rate limiting.** Registration and login routes do not implement per-IP/account throttling or progressive abuse controls. Add rate limits, monitoring and safe lockout behaviour before launch.
6. **No email verification or password recovery workflow found.** Add verified email ownership, expiring single-use reset tokens, and safe account recovery before public onboarding.
7. **No administrator bootstrap workflow found.** Public registration maps roles to customer or seller; an attempted `admin` role is converted to `customer`. Admin-only moderation endpoints exist, but a controlled first-admin provisioning and recovery process must be designed before operating a public marketplace.
8. **No production security-header policy found in the HTTP response path.** Add and test appropriate headers, including a carefully configured Content-Security-Policy, frame restrictions, MIME sniffing protection and referrer policy. Avoid enabling a policy that breaks existing inline scripts until the frontend is refactored or nonces/hashes are configured.

### P1 — Resolve before or during a controlled pilot

1. **Sample records are automatically seeded.** The default seed includes named Umoja businesses, listings, an event, a community post and an advertisement. These are test fixtures and must not be presented as verified real businesses in a public launch. Separate development fixtures from production initialization and make production start with clean data.
2. **Image and video storage is embedded in JSON records as data URLs.** This inflates request bodies and database files, increases backup costs and makes media delivery inefficient. Move media to object storage with validation, size limits, content scanning and generated thumbnails.
3. **No pagination strategy is evident for several large public collections.** Introduce server-side pagination/filtering for listings, businesses, reviews, community content and other growing datasets.
4. **No operational email, push delivery or monitoring configuration is present in this ZIP.** Add provider integrations, delivery retries, error reporting, uptime checks and operational alerts.
5. **The app is a single large frontend and backend source file.** This is not a launch blocker by itself, but splitting route modules, services, validation and UI modules will make security review and regression testing safer.
6. **Country-specific architecture is not yet established.** Add country, currency, phone format and administrative-area models while retaining Kenya/KES as the launch defaults.
7. **PWA offline behaviour is limited to the application shell.** API requests are deliberately not cached. Offline browsing of current listings and queued offline actions are not implemented and must not be advertised as available.

## 4. PWA observations

- Manifest declares Karibu Kenya, standalone display, start URL `/`, and 192px/512px icons.
- `index.html` registers the service worker only when the page is served over HTTPS.
- The service worker caches the application shell and falls back to cached HTML for navigation when offline.
- API requests are excluded from caching.
- A hosted HTTPS deployment is still required for normal browser installation and production use.
- Android Play Store distribution still requires a signed Android package (for example, via Capacitor), store assets, privacy disclosures and release testing.

## 5. Recommended implementation order

1. Preserve and back up the current baseline; remove sample fixtures from production startup.
2. Design and migrate to PostgreSQL with migrations, indexes, constraints and transaction boundaries.
3. Move images/videos to persistent object storage and migrate existing media references safely.
4. Implement secure sessions, rate limiting, email verification, password reset and admin provisioning.
5. Add security headers, strict CORS, request validation, audit logging and abuse monitoring.
6. Implement country-aware location and currency models with Kenya as the initial default.
7. Deploy to HTTPS hosting with backups, restore tests, monitoring and a custom domain.
8. Complete PWA testing, then package and test the Android application.
9. Run end-to-end, authorization, privacy, load and real-user pilot tests before public launch.

## 6. Important audit limitations

This was a static review and local smoke test, not a formal penetration test, independent code audit, accessibility certification, load test or complete end-to-end test of every feature. The test server used an isolated extracted copy of the ZIP. No production hosting account, domain, live email provider, payment provider or Play Console account was connected. Feature buttons and every API workflow have not yet been individually exercised.

## Release note

v3.19 is a versioned technical-audit checkpoint. It updates the project version and service-worker cache identifier and adds this report. It does not claim to have implemented PostgreSQL, production security, email workflows, cloud hosting or Play Store publication.

## v3.20 follow-up — database preparation and data safety

- Added PostgreSQL schema foundation and a JSONB staging table to preserve all 74 legacy collection arrays without dropping feature-specific fields.
- Added a transactional JSON-to-PostgreSQL staging importer. It writes a timestamped source backup first and never modifies the source JSON file.
- Added a store validator. The supplied store validates as 74 array collections containing 12 total records.
- Fixed the destructive JSON recovery path: an existing unreadable/invalid store now causes a clear startup failure and is preserved; it is no longer silently replaced with demo seed data.
- JSON writes now use a temporary file followed by an atomic rename.
- Production startup refuses to generate demo seed data when the store is missing unless explicitly overridden.
- Syntax checks passed for server, frontend and migration scripts; local health endpoint returned HTTP 200; corrupt-store preservation test passed.

**Remaining limitation:** the live server still uses the synchronous JSON-backed in-memory store. PostgreSQL is not yet the live runtime database. The next step is the asynchronous repository refactor and route-by-route cutover, followed by database integration and concurrency tests. The existing unrestricted CORS and localStorage bearer-token findings from v3.19 also remain open.
