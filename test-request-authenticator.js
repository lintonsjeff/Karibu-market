'use strict';
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { createRequestAuthenticator, requestToken, readCookie } = require('../db/request-authenticator');
const { createAccountAuthAdapter } = require('../db/account-auth-adapter');

(async () => {
  assert.equal(readCookie('a=1; karibu_session=abc%2B123; x=y', 'karibu_session'), 'abc+123');
  assert.equal(readCookie('a=1; malformed=%E0%A4%A', 'malformed'), '%E0%A4%A');
  assert.equal(requestToken({ headers: { authorization: 'Bearer token-one', cookie: 'karibu_session=token-two' } }), 'token-one');
  assert.equal(requestToken({ headers: { authorization: 'Basic abc', cookie: 'karibu_session=token-two' } }), 'token-two');
  assert.equal(requestToken({ headers: {} }), '');

  const calls = [];
  const adapter = createAccountAuthAdapter({
    async findActiveSessionUser(hash, now) {
      calls.push({ hash, now });
      if (hash === crypto.createHash('sha256').update('valid-cookie').digest('hex')) {
        return { id: 'u1', name: 'Test User', email: 'test@example.com', role: 'customer', account_status: 'active', email_verified: true };
      }
      return null;
    }
  });
  const auth = createRequestAuthenticator(adapter);
  const now = new Date('2026-12-09T12:00:00.000Z');
  const user = await auth.authenticate({ headers: { cookie: 'karibu_session=valid-cookie' } }, now);
  assert.equal(user.id, 'u1');
  assert.equal(calls[0].hash, crypto.createHash('sha256').update('valid-cookie').digest('hex'));
  assert.equal(calls[0].now, now);
  assert.equal(await auth.authenticate({ headers: { cookie: 'karibu_session=invalid' } }), null);
  assert.equal(await auth.authenticate({ headers: {} }), null);

  const precedence = await auth.authenticate({ headers: { authorization: 'Bearer invalid', cookie: 'karibu_session=valid-cookie' } });
  assert.equal(precedence, null, 'A supplied Bearer token takes precedence over the cookie.');
  assert.throws(() => createRequestAuthenticator(null), /adapter/);
  assert.throws(() => createRequestAuthenticator(adapter, { cookieName: '' }), /cookie name/);
  console.log('Request authenticator tests passed: cookie parsing, Bearer precedence, SHA-256 hashing, async lookup, expiry-time forwarding, invalid sessions and configuration validation.');
})().catch(error => { console.error(error); process.exitCode = 1; });
