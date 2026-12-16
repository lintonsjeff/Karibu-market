# Karibu Kenya v3.52 — PWA installation and offline shell

## Changes
- Added iOS home-screen metadata and touch icon reference.
- Added an offline fallback page for failed navigation requests.
- Updated service-worker cache version and activation cleanup.
- Kept API endpoints excluded from service-worker caching.
- Added PWA manifest, icon, cache and offline behavior static checks.

## Validation
Run `npm run test:pwa` and `npm run test:security`. These checks validate project configuration and server behavior; they do not replace a real-device installation test over HTTPS.

## Limitations
Karibu remains a Progressive Web App backed by the existing Node.js service. This release does not create a signed APK/AAB, Play Store listing, live hosting deployment, or offline access to account data and marketplace APIs.
