'use strict';
const assert = require('node:assert/strict');
const { createAccountAuthAdapter, mapSessionUser } = require('../db/account-auth-adapter');

async function run() {
  const now = new Date('2026-12-09T12:00:00.000Z');
  let received;
  const adapter = createAccountAuthAdapter({
    async findActiveSessionUser(hash, at) {
      received = { hash, at };
      return {
        id: 'u1', name: 'Canonical Name', email: 'user@example.test', role: 'seller',
        password_hash: 'canonical-hash', salt: 'canonical-salt',
        created_at: now, updated_at: now, email_verified: true,
        email_verified_at: now, account_status: 'active', suspended_at: null,
        user_legacy_payload: { id: 'stale-id', name: 'Old Name', customPreference: 'kept', role: 'customer' }
      };
    }
  });
  assert.equal(await adapter.resolveUser('', now), null);
  const user = await adapter.resolveUser('session-hash', now);
  assert.deepEqual(received, { hash: 'session-hash', at: now });
  assert.equal(user.id, 'u1');
  assert.equal(user.name, 'Canonical Name');
  assert.equal(user.role, 'seller');
  assert.equal(user.passwordHash, 'canonical-hash');
  assert.equal(user.emailVerified, true);
  assert.equal(user.accountStatus, 'active');
  assert.equal(user.customPreference, 'kept');
  assert.equal(mapSessionUser({ id: 'u2', account_status: 'suspended', email_verified: true }), null);
  assert.equal(mapSessionUser({ id: 'u3', account_status: 'active', email_verified: false }), null);
  assert.equal(mapSessionUser({ id: 'u4', account_status: 'active' }), null, 'Missing verification state fails closed.');
  assert.equal(mapSessionUser(null), null);
  assert.throws(() => createAccountAuthAdapter({}), /findActiveSessionUser/);
  console.log('Account auth adapter tests passed (legacy payload compatibility, canonical field precedence, inactive-account and unverified-account rejection, empty-token handling).');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
