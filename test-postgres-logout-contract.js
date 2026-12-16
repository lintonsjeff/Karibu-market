'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createSessionLogout } = require('../db/session-logout');
(async () => {
  const calls = [];
  const service = createSessionLogout({
    async revokeSessionByTokenHash(hash) { calls.push(hash); return hash === crypto.createHash('sha256').update('logout-token').digest('hex') ? 1 : 0; }
  });
  assert.equal(await service.revoke('logout-token'), 1);
  assert.equal(calls[0], crypto.createHash('sha256').update('logout-token').digest('hex'));
  assert.equal(await service.revoke(''), 0);
  assert.equal(calls.length, 1, 'Empty tokens must not reach the repository.');
  assert.throws(() => createSessionLogout({}), /revokeSessionByTokenHash/);
  console.log('PostgreSQL logout contract tests passed: token hashing, repository revocation and empty-token handling.');
})().catch(error => { console.error(error); process.exitCode = 1; });
