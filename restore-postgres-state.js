'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { parseSnapshot } = require('../db/state-snapshot');
const { syncCoreRelational } = require('../db/relational-sync');
const root = path.resolve(__dirname, '..');
async function main() {
  const source = path.resolve(process.argv[2] || '');
  if (!process.argv[2] || !process.argv.includes('--confirm-empty-database')) throw new Error('Usage: npm run restore:postgres -- backups/<snapshot>.json --confirm-empty-database');
  if (!source.startsWith(path.join(root, 'backups') + path.sep)) throw new Error('Restore source must be inside the project backups/ directory.');
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. No database was contacted.');
  const snapshot = parseSnapshot(fs.readFileSync(source, 'utf8'));
  const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' } });
  await client.connect();
  try {
    await client.query('BEGIN');
    try {
      await client.query(fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8'));
      await client.query('CREATE TABLE IF NOT EXISTS karibu_app_state (id SMALLINT PRIMARY KEY CHECK (id=1), state JSONB NOT NULL, revision BIGINT NOT NULL DEFAULT 1, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
      const occupied = await client.query(`SELECT
        EXISTS(SELECT 1 FROM karibu_app_state WHERE id=1) AS has_state,
        (SELECT COUNT(*)::int FROM users) AS users,
        (SELECT COUNT(*)::int FROM businesses) AS businesses,
        (SELECT COUNT(*)::int FROM listings) AS listings,
        (SELECT COUNT(*)::int FROM user_sessions) AS sessions,
        (SELECT COUNT(*)::int FROM legacy_records) AS legacy_records,
        (SELECT COUNT(*)::int FROM email_verification_tokens) AS verification_tokens,
        (SELECT COUNT(*)::int FROM password_reset_tokens) AS reset_tokens,
        (SELECT COUNT(*)::int FROM account_audit_events) AS audit_events`);
      const row = occupied.rows[0];
      const occupiedTables = ['users', 'businesses', 'listings', 'sessions', 'legacy_records', 'verification_tokens', 'reset_tokens', 'audit_events'];
      if (row.has_state || occupiedTables.some(key => Number(row[key]) > 0)) throw new Error('Target database is not empty. Restore is refused to protect existing data.');
      await client.query('INSERT INTO karibu_app_state(id,state,revision) VALUES(1,$1::jsonb,1)', [JSON.stringify(snapshot.state)]);
      const projection = await syncCoreRelational(client, snapshot.state);
      await client.query('COMMIT');
      console.log(JSON.stringify({ status: 'success', source: path.relative(root, source), sha256: snapshot.sha256, collections: Object.keys(snapshot.state).length, records: Object.values(snapshot.state).reduce((n, rows) => n + rows.length, 0), projection, note: 'Restored only into an empty database. Verify with npm run check:postgres-readiness before starting the app.' }, null, 2));
    } catch (error) { await client.query('ROLLBACK'); throw error; }
  } finally { await client.end(); }
}
main().catch(error => { console.error(`PostgreSQL restore failed: ${error.message}`); process.exitCode = 1; });
