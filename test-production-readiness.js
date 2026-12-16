'use strict';
const assert = require('node:assert/strict');
const { inspectProductionEnvironment } = require('./check-production-readiness');
const good = {
  NODE_ENV: 'production',
  KARIBU_PUBLIC_URL: 'https://karibu.example.ke',
  KARIBU_EMAIL_WEBHOOK_URL: 'https://mail.example.ke/send',
  KARIBU_EMAIL_WEBHOOK_SECRET: 'a'.repeat(48),
  DATABASE_URL: 'postgresql://user:password@db.example.ke:5432/karibu',
  PGSSL: 'true',
  PGSSL_REJECT_UNAUTHORIZED: 'true',
  PORT: '8080',
  KARIBU_EMAIL_FROM: 'Karibu <hello@example.ke>'
};
const ready = inspectProductionEnvironment(good);
assert.equal(ready.ready, true, 'valid production environment passes');
assert.equal(ready.summary.failed, 0);
assert.equal(ready.checks.find(x => x.name === 'DATABASE_URL').status, 'pass');
assert(!JSON.stringify(ready).includes('password'), 'report must not expose database credentials');
const bad = inspectProductionEnvironment({ ...good, NODE_ENV: 'development', KARIBU_PUBLIC_URL: 'http://karibu.example.ke', PGSSL: 'false', KARIBU_EMAIL_WEBHOOK_SECRET: 'short' });
assert.equal(bad.ready, false, 'invalid production environment fails');
assert(bad.summary.failed >= 4, 'all major configuration errors are reported');
const bootstrap = inspectProductionEnvironment({ ...good, KARIBU_ADMIN_BOOTSTRAP_SECRET: 'one-time-secret' });
assert.equal(bootstrap.ready, true, 'remaining bootstrap secret is a warning, not a hard block');
assert.equal(bootstrap.summary.warnings, 1);
console.log('Production readiness tests passed.');
