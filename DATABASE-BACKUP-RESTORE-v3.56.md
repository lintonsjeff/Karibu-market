# Karibu Kenya v3.56 — PostgreSQL backup and restore

## Scope and important limitations

These commands back up and restore the authoritative `karibu_app_state.state` JSONB document used by the current PostgreSQL runtime. They are application-state snapshots, not full physical PostgreSQL backups: they do not include schema objects, PostgreSQL roles, extensions, server configuration, WAL, or unrelated tables. Keep using the database provider's automated backups/PITR for full database disaster recovery.

The snapshot may contain personal information and password hashes. Store it in access-controlled encrypted storage, restrict access, and follow applicable retention/privacy requirements. The script writes local files with owner-only permissions where supported; it does not encrypt them.

## Create an application-state snapshot

1. Configure `DATABASE_URL` and provider-required TLS settings (`PGSSL=true` where appropriate; certificate verification remains enabled by default).
2. Run `npm run check:postgres-readiness` first.
3. Run `npm run backup:postgres`.
4. Copy the resulting `backups/karibu-postgres-*.json` to secure encrypted storage outside the app server. Do not commit backups to Git or upload them to a public location.
5. Record the SHA-256 value and test restore periodically in a separate disposable database.

The command reads one consistent JSONB state row, includes its revision and update time, and stores a SHA-256 checksum of the state. It refuses to overwrite an existing output file.

## Restore into an empty database only

1. Provision a separate, empty PostgreSQL database. Never rehearse against production.
2. Place the snapshot under the project's `backups/` directory.
3. Review the file and confirm the target database connection string points to the intended empty database.
4. Run `npm run restore:postgres -- backups/<snapshot-name>.json --confirm-empty-database`.
5. Run `npm run check:postgres-readiness` and inspect the restored application before directing traffic to it.

Restore verifies the snapshot format and checksum, then uses one transaction to create the current schema, insert the state document and rebuild normalized core projections. It refuses to proceed if the state row or any core users/businesses/listings/sessions already exist. A failed restore rolls back.

## Recovery cautions

- Do not restore into a database containing live user data. This command is intentionally not an overwrite or merge tool.
- Do not run JSON mode and PostgreSQL mode as independently writable production systems; reconcile data before changing storage modes.
- Keep provider-native automated backups enabled. A state snapshot alone is not a complete PostgreSQL backup.
- A successful automated test is not a substitute for a real restore rehearsal against the selected hosting provider.
