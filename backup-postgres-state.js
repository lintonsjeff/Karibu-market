'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');
const { createSnapshot } = require('../db/state-snapshot');
const root = path.resolve(__dirname, '..');
async function main() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is required. No database was contacted.');
  const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' } });
  await client.connect();
  try {
    const result = await client.query('SELECT state, revision, updated_at FROM karibu_app_state WHERE id=1');
    if (result.rowCount !== 1) throw new Error('The Karibu PostgreSQL state row is missing; no snapshot was written.');
    const snapshot = createSnapshot(result.rows[0].state);
    const dir = path.join(root, 'backups');
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const target = path.resolve(process.argv[2] || path.join(dir, `karibu-postgres-${new Date().toISOString().replace(/[:.]/g, '-')}.json`));
    if (!target.startsWith(dir + path.sep) && process.argv[2]) throw new Error('Backup destination must be inside the project backups/ directory.');
    fs.writeFileSync(target, `${JSON.stringify({ ...snapshot, revision: String(result.rows[0].revision), databaseUpdatedAt: result.rows[0].updated_at }, null, 2)}\n`, { flag: 'wx', mode: 0o600 });
    console.log(JSON.stringify({ status: 'success', file: path.relative(root, target), sha256: snapshot.sha256, collections: Object.keys(snapshot.state).length, records: Object.values(snapshot.state).reduce((n, rows) => n + rows.length, 0), revision: String(result.rows[0].revision), note: 'Encrypted storage is not provided by this script. Protect the backup because it may contain personal data and password hashes.' }, null, 2));
  } finally { await client.end(); }
}
main().catch(error => { console.error(`PostgreSQL backup failed: ${error.message}`); process.exitCode = 1; });
