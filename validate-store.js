'use strict';
const fs = require('node:fs');
const path = require('node:path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'store.json'));
if (!fs.existsSync(file)) { console.error(`Store file not found: ${file}`); process.exit(1); }
let store;
try { store = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch (e) { console.error(`Invalid JSON; original file was not changed: ${e.message}`); process.exit(1); }
if (!store || Array.isArray(store) || typeof store !== 'object') { console.error('Store root must be a JSON object.'); process.exit(1); }
const report = Object.entries(store).map(([name, value]) => ({ collection: name, type: Array.isArray(value) ? 'array' : typeof value, records: Array.isArray(value) ? value.length : null }));
const invalid = report.filter(x => x.type !== 'array');
console.log(JSON.stringify({ file, collections: report.length, arrayCollections: report.length - invalid.length, nonArrayCollections: invalid, totalRecords: report.reduce((n, x) => n + (x.records || 0), 0) }, null, 2));
if (invalid.length) process.exitCode = 2;
