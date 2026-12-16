# Karibu Kenya v3.54 — release verification

Run `npm run verify:release` from the project root after installing dependencies.

The command performs JavaScript syntax checks, runs every `scripts/test-*.js` test in alphabetical order, and validates the bundled store. It stops only after collecting the results, then exits non-zero if any check fails. This is a repeatable local release gate; it is not a live deployment, live PostgreSQL integration test, security certification, or Android device test.

## Before publishing a release

- Review the complete release notes and inspect the ZIP contents.
- Run the release verification command on the exact source tree being packaged.
- Run `npm run check:production-readiness` with deployment secrets configured in the host environment.
- Run `npm run check:postgres-readiness` against the actual target database.
- Keep a verified encrypted backup and test restoring it before migration or launch.
- Deploy one application instance only until the PostgreSQL advisory-lock architecture is redesigned.

Do not commit `.env` files, credentials, private keys, production exports, or real customer data.
