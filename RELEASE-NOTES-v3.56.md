# Karibu Kenya v3.56

## PostgreSQL state backup and safe restore preparation

- Added a checksummed application-state snapshot format with strict JSON collection validation.
- Added `npm run backup:postgres` to export the authoritative PostgreSQL state row to a new owner-only local file.
- Added `npm run restore:postgres -- backups/<file>.json --confirm-empty-database` to restore only into an empty database, in one transaction, and rebuild normalized core projections.
- Added checksum/format validation tests and a backup/restore runbook.

## Important limits

These are application-state snapshots, not full PostgreSQL physical backups. They do not replace provider-native backups or point-in-time recovery. Backup files are not encrypted by the application and may contain sensitive user data. No live PostgreSQL backup or restore was performed for this release; integration testing against the chosen provider remains required.
