'use strict';
// One-time lossless import of legacy JSON collections into PostgreSQL JSONB.
// This does NOT switch the live HTTP application to PostgreSQL; that requires
// the later async repository refactor and production integration tests.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Client } = require('pg');
const { validateMigrationIntent } = require('../db/migration-guard');
const { inspectMigration } = require('../db/migration-preflight');
const root = path.resolve(__dirname, '..');
const source = path.resolve(process.argv[2] || path.join(root, 'data', 'store.json'));
const schema = fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8');
function recordId(record, index) {
  if (record && typeof record === 'object' && !Array.isArray(record) && record.id != null) return String(record.id);
  return `row_${index}_${crypto.createHash('sha256').update(JSON.stringify(record)).digest('hex').slice(0, 16)}`;
}
async function main() {
  const intent = validateMigrationIntent({ argv: process.argv.slice(3), env: process.env });
  if (!intent.ok) throw new Error(intent.errors.join(' '));
  if (!fs.existsSync(source)) throw new Error(`Source JSON file not found: ${source}`);
  const raw = fs.readFileSync(source, 'utf8');
  const preflight = inspectMigration(raw);
  if (!preflight.ok) throw new Error(`Source preflight failed: ${preflight.errors.join(' ')}`);
  const store = JSON.parse(raw);
  const sourceSha256 = crypto.createHash('sha256').update(raw).digest('hex');
  const collectionCounts = {};
  for (const [collection, value] of Object.entries(store)) {
    if (!Array.isArray(value)) throw new Error(`Collection ${collection} is not an array; refusing partial migration.`);
    const ids = new Set();
    for (let i = 0; i < value.length; i++) {
      const key = recordId(value[i], i);
      if (ids.has(key)) throw new Error(`Duplicate record id in ${collection}: ${key}. Resolve duplicates before importing.`);
      ids.add(key);
    }
    collectionCounts[collection] = value.length;
  }
  const backupDir = path.join(root, 'backups'); fs.mkdirSync(backupDir, { recursive: true });
  const backup = path.join(backupDir, `store-before-postgres-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  fs.writeFileSync(backup, raw, { flag: 'wx' });
  const client = new Client({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' } });
  await client.connect();
  try {
    await client.query('BEGIN');
    const existing = await client.query(`SELECT
      to_regclass('public.legacy_records') AS legacy_table,
      to_regclass('public.karibu_app_state') AS app_state_table,
      to_regclass('public.migration_imports') AS imports_table,
      to_regclass('public.users') AS users_table,
      to_regclass('public.businesses') AS businesses_table,
      to_regclass('public.listings') AS listings_table,
      to_regclass('public.user_sessions') AS sessions_table`);
    if (existing.rows[0].app_state_table) throw new Error('Target already contains karibu_app_state. Refusing import into an initialized application database.');
    for (const [tableKey, tableName] of [['legacy_table','legacy_records'],['imports_table','migration_imports'],['users_table','users'],['businesses_table','businesses'],['listings_table','listings'],['sessions_table','user_sessions']]) {
      if (!existing.rows[0][tableKey]) continue;
      const count = await client.query(`SELECT COUNT(*)::int AS count FROM ${tableName}`);
      if (count.rows[0].count > 0) throw new Error(`Target ${tableName} table is not empty. Use a fresh isolated staging database.`);
    }
    await client.query(schema);
    await client.query(`CREATE TABLE IF NOT EXISTS migration_imports (source_sha256 TEXT PRIMARY KEY, source_name TEXT NOT NULL, collection_counts JSONB NOT NULL, total_records INTEGER NOT NULL, imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW())`);
    const prior = await client.query('SELECT source_sha256 FROM migration_imports WHERE source_sha256=$1', [sourceSha256]);
    if (prior.rowCount) throw new Error('This exact JSON source has already been imported. No records were changed.');
    let imported = 0;
    for (const [collection, value] of Object.entries(store)) {
      if (!Array.isArray(value)) throw new Error(`Collection ${collection} is not an array; refusing partial migration.`);
      for (let i = 0; i < value.length; i++) {
        const result = await client.query(
          `INSERT INTO legacy_records(collection, record_id, payload) VALUES ($1,$2,$3::jsonb)
           ON CONFLICT(collection, record_id) DO NOTHING`,
          [collection, recordId(value[i], i), JSON.stringify(value[i])]
        );
        if (result.rowCount !== 1) throw new Error(`Existing PostgreSQL record conflicts with ${collection}/${recordId(value[i], i)}. Import aborted without overwriting existing data.`);
        imported++;
      }
    }
    await client.query('INSERT INTO migration_imports(source_sha256,source_name,collection_counts,total_records) VALUES ($1,$2,$3::jsonb,$4)', [sourceSha256, path.basename(source), JSON.stringify(collectionCounts), imported]);
    await client.query('COMMIT');
    console.log(JSON.stringify({ status: 'success', target: 'staging', source, backup, collections: Object.keys(store).length, importedRecords: imported, sourceSha256, collectionCounts, note: 'Lossless, non-overwriting staging import completed. Live application still uses JSON until the async repository cutover.' }, null, 2));
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally { await client.end(); }
}
main().catch(error => { console.error(`Migration failed: ${error.message}`); process.exitCode = 1; });
