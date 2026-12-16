# Karibu Kenya v3.41 release notes

## Administrator roles and bootstrap

- Added transactional PostgreSQL administrator role changes for customer, seller and admin roles.
- Serialized role changes with an advisory transaction lock to protect the last-active-admin invariant.
- Only active, email-verified accounts may be promoted to administrator.
- Role changes update the normalized role and legacy JSON payload and create an audit event atomically.
- Added a one-time offline bootstrap command that requires an existing active, verified account and refuses to run if an active administrator already exists.
- Added `PATCH /api/admin/users/:id/role`; JSON-only mode remains supported.

## Validation

- PostgreSQL repository contract tests use mocked clients. No live PostgreSQL connection or deployment was performed.
- See `AUTH-CUTOVER-STATUS-v3.41.md` for remaining work.
