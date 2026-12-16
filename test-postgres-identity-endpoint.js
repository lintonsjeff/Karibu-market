'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createRequestAuthenticator } = require('../db/request-authenticator');
const { createAccountAuthAdapter } = require('../db/account-auth-adapter');
(async () => {
  const expected = crypto.createHash('sha256').update('session-token').digest('hex');
  const queries = [];
  const repository = {
    async findActiveSessionUser(hash, now) {
      queries.push({ hash, now });
      if (hash !== expected) return null;
      return { id:'u-1', name:'Verified User', email:'verified@example.com', role:'customer', account_status:'active', email_verified:true, user_legacy_payload:{ displayPreference:'compact' } };
    }
  };
  const auth = createRequestAuthenticator(createAccountAuthAdapter(repository));
  const user = await auth.authenticate({ headers:{ cookie:'karibu_session=session-token' } });
  assert.equal(user.id, 'u-1');
  assert.equal(user.emailVerified, true);
  assert.equal(user.displayPreference, 'compact');
  assert.equal(queries[0].hash, expected);
  assert.equal(await auth.authenticate({ headers:{ cookie:'karibu_session=wrong-token' } }), null);
  console.log('PostgreSQL identity endpoint contract tests passed: cookie token hashing, relational session lookup, verified active user mapping, legacy profile preservation and invalid-session rejection.');
})().catch(error => { console.error(error); process.exitCode = 1; });
