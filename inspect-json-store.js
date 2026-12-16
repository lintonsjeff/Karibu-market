'use strict';
// Offline preflight for the JSON -> PostgreSQL staging import. Never contacts a database.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const source = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'store.json'));
if (!fs.existsSync(source)) throw new Error(`Source JSON file not found: ${source}`);
const raw = fs.readFileSync(source, 'utf8');
const store = JSON.parse(raw);
if (!store || Array.isArray(store) || typeof store !== 'object') throw new Error('Store root must be a JSON object.');
const collections = {}; let totalRecords = 0; const errors = [];
for (const [name, rows] of Object.entries(store)) {
  if (!Array.isArray(rows)) { errors.push(`${name}: expected an array`); continue; }
  const seen = new Set(); let duplicateIds = 0; let recordsWithoutId = 0;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) { errors.push(`${name}: contains a non-object record`); continue; }
    if (row.id == null || String(row.id).trim() === '') recordsWithoutId++;
    else { const id = String(row.id); if (seen.has(id)) duplicateIds++; seen.add(id); }
  }
  collections[name] = { records: rows.length, uniqueExplicitIds: seen.size, duplicateExplicitIds: duplicateIds, recordsWithoutId };
  totalRecords += rows.length;
  if (duplicateIds) errors.push(`${name}: ${duplicateIds} duplicate explicit id(s)`);
}
const report = { status: errors.length ? 'blocked' : 'ready_for_database_import', source, sha256: crypto.createHash('sha256').update(raw).digest('hex'), bytes: Buffer.byteLength(raw), collectionCount: Object.keys(store).length, totalRecords, collections, errors, databaseContacted: false };
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
