# Karibu Kenya v3.50 — Smarter nearby recommendations

## What changed
- Added a visible **Recommended near you** section to the home page.
- Recommendations now use the selected estate, market or town from the nearby search field as a relevance boost without hiding useful listings from other areas.
- Listings from businesses marked open receive a small ranking boost.
- The recommendation response includes each business open status and optional map coordinates.
- When the customer grants location permission, the phone ranks map-pinned recommendations by straight-line distance locally. GPS coordinates are not sent to the server. Listings without map pins and wider-area options remain available.
- Added a refresh action and retained save/contact interactions.
- Updated the service-worker cache and release version to 3.50.0.

## Notes
- Distance ranking requires the customer to grant browser location permission and businesses to have accurate map pins.
- Straight-line distance is an estimate, not road or travel distance.
- Open status reflects the business setting and may not be live-confirmed.
- This is still the Node.js web/PWA application foundation, not a native Android APK or production deployment.
