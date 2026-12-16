'use strict';
const assert = require('node:assert/strict');
const { hydrateRequestAuth, getRequestUser } = require('../db/request-auth-context');

(async () => {
  const req = { headers: {} };
  assert.equal(getRequestUser(req, { postgresEnabled: true }), null, 'PostgreSQL mode fails closed before auth hydration');
  const fresh = { id: 'u1', role: 'admin', accountStatus: 'active' };
  await hydrateRequestAuth(req, { async authenticate() { return fresh; } });
  assert.equal(getRequestUser(req, { postgresEnabled: true }), fresh, 'current PostgreSQL identity is used');
  req.authenticatedUser = null;
  assert.equal(getRequestUser(req, { postgresEnabled: true }), null, 'revoked/invalid sessions cannot fall back to stale JSON identity');
  const legacyReq = { legacy: true };
  assert.equal(getRequestUser(legacyReq, { legacyResolver: value => value.legacy ? { id: 'legacy-user' } : null }).id, 'legacy-user');
  await assert.rejects(() => hydrateRequestAuth({}, { async authenticate() { throw new Error('database unavailable'); } }), /database unavailable/);
  await assert.rejects(() => hydrateRequestAuth({}, null), /authenticator/);
  assert.throws(() => getRequestUser({}, { postgresEnabled: false }), /legacy user resolver/);
  console.log('Request auth context tests passed: PostgreSQL fail-closed behavior, fresh identity, revoked session rejection, JSON compatibility and database error propagation.');
})().catch(error => { console.error(error); process.exitCode = 1; });
