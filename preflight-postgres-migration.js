'use strict';
const path = require('node:path');
const { inspectFile } = require('../db/migration-preflight');
const source = path.resolve(process.argv[2] || path.join(__dirname, '..', 'data', 'store.json'));
try {
  const report = inspectFile(source);
  process.stdout.write(`${JSON.stringify({ source, ...report, databaseContacted: false, writesPerformed: false }, null, 2)}\n`);
  if (!report.ok) process.exitCode = 1;
} catch (error) {
  process.stderr.write(`Migration preflight failed: ${error.message}\n`);
  process.exitCode = 1;
}
