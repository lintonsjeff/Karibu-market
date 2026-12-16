'use strict';
const assert = require('node:assert/strict');
const { toLegacyAccount, upsertLegacyAccount } = require('../db/account-mirror');
const row = {
  id: 'u1', name: 'Amina', email: 'amina@example.test', role: 'seller', salt: 'salt-v2',
  password_hash: 'hash-v2', email_verified: true, email_verified_at: new Date('2026-01-01T00:00:00Z'),
  account_status: 'suspended', suspended_at: new Date('2026-02-01T00:00:00Z'),
  created_at: new Date('2025-01-01T00:00:00Z'), updated_at: new Date('2026-02-01T00:00:00Z'),
  legacy_payload: { id: 'u1', displayPreference: 'compact', phone: '+254700000000', role: 'customer' }
};
const account = toLegacyAccount(row);
assert.equal(account.role, 'seller');
assert.equal(account.accountStatus, 'suspended');
assert.equal(account.passwordHash, 'hash-v2');
assert.equal(account.displayPreference, 'compact');
assert.equal(account.phone, '+254700000000');
assert.equal(toLegacyAccount(null), null);
const users = [{ id: 'u1', name: 'Old', customFlag: true }, { id: 'u2', name: 'Other' }];
const merged = upsertLegacyAccount(users, row);
assert.equal(users.length, 2, 'existing account is updated rather than duplicated');
assert.equal(merged.name, 'Amina');
assert.equal(merged.customFlag, true, 'in-memory fields not in relational payload remain intact');
const inserted = upsertLegacyAccount(users, { ...row, id: 'u3', legacy_payload: { nickname: 'New' } });
assert.equal(users.length, 3);
assert.equal(inserted.nickname, 'New');
assert.equal(upsertLegacyAccount(users, null), null);
assert.throws(() => upsertLegacyAccount({}, row), /array/);
console.log('Account mirror mapping tests passed.');
