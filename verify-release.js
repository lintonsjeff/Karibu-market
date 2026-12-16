'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const checks = [];
function run(name, command, args) {
  const result = spawnSync(command, args, { cwd: root, encoding: 'utf8', env: process.env });
  const ok = result.status === 0;
  checks.push({ name, status: ok ? 'pass' : 'fail' });
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${name}\n`);
  if (!ok) {
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
  }
  return ok;
}
if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
  process.stderr.write('Invalid package version.\n');
  process.exit(1);
}
const syntaxFiles = ['server.js', 'app.js', 'public/app.js', 'public/sw.js', 'scripts/check-deployment.js', 'scripts/backup-postgres-state.js', 'scripts/restore-postgres-state.js', 'db/state-snapshot.js', 'db/migration-preflight.js', 'db/migration-guard.js', 'db/relational-projection.js', 'db/relational-sync.js', 'db/marketplace-read-repository.js', 'scripts/migrate-json-to-postgres.js', 'scripts/preflight-postgres-migration.js'];
for (const file of syntaxFiles) run(`Syntax: ${file}`, process.execPath, ['--check', file]);
const testFiles = fs.readdirSync(path.join(root, 'scripts')).filter(name => /^test-.*\.js$/.test(name)).sort();
for (const file of testFiles) run(`Test: ${file}`, process.execPath, [path.join('scripts', file)]);
run('Store validation', process.execPath, ['scripts/validate-store.js']);
const failed = checks.filter(x => x.status === 'fail').length;
const summary = { version: pkg.version, passed: checks.length - failed, failed, checks };
process.stdout.write(`\n${JSON.stringify(summary, null, 2)}\n`);
if (failed) process.exitCode = 1;
