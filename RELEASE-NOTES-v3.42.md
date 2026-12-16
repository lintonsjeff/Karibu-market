# Karibu Kenya v3.42

## PostgreSQL account mirror consistency

- Added `db/account-mirror.js` to map normalized PostgreSQL account rows into the legacy account structure used by existing marketplace routes.
- Preserves legacy profile fields while refreshing authoritative identity, role, password, email verification and account status fields.
- PostgreSQL administrator role changes now record the actual pre-change database role in audit details.
- PostgreSQL administrator role and status routes reload the full account after the relational update before synchronizing the runtime snapshot.
- Added `test:account-mirror`.

## Validation

- Account mirror mapping tests cover updates, inserts, preserved profile fields and invalid input.
- Full existing automated suites are run for this release; see release validation results.
- No live PostgreSQL connection was available, so PostgreSQL integration remains unverified.
