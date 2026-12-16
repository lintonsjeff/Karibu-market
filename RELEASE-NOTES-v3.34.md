# Karibu Kenya v3.34.0

## Security improvement
- PostgreSQL active-session lookup now requires `account_status = active` and `email_verified = TRUE`.
- The account-auth adapter independently rejects unverified accounts and missing verification state (fail closed).
- Regression tests verify both the SQL condition and adapter behavior.

## Validation
See the v3.34 test results in the release handoff.

## Limitations
- Existing HTTP routes still use the legacy JSON-backed authentication helpers.
- PostgreSQL authentication route cutover and live PostgreSQL integration testing remain outstanding.
