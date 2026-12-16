'use strict';
const assert = require('node:assert/strict');
const { inspectCoreProjection } = require('../db/postgres-core-audit');
const state = { users: [], businesses: [], listings: [], sessions: [] };

async function run() {
  let queryIndex = 0;
  const matching = await inspectCoreProjection({ async query(sql) {
    if (queryIndex++ === 0) { assert.match(sql, /karibu_app_state/); return { rows: [{ state, revision: 7 }] }; }
    return { rows: [] };
  }});
  assert.equal(matching.checked, true);
  assert.equal(matching.consistent, true);
  assert.deepEqual(matching.mismatches, []);
  assert.equal(matching.sourceRevision, '7');

  const populatedState = { users: [{ id:'u1', name:'A', email:'a@example.com', passwordHash:'hash', salt:'salt' }], businesses: [], listings: [], sessions: [] };
  queryIndex = 0;
  const drift = await inspectCoreProjection({ async query(sql) {
    if (queryIndex++ === 0) return { rows: [{ state: populatedState, revision: 8 }] };
    if (/FROM users/.test(sql)) return { rows: [{ id:'u1',name:'Changed',email:'a@example.com',email_normalized:'a@example.com',role:'customer',password_hash:'hash',salt:'salt',created_at:null,updated_at:null,email_verified:true,email_verified_at:null,account_status:'active',suspended_at:null,legacy_payload:populatedState.users[0] }] };
    return { rows: [] };
  }});
  assert.equal(drift.consistent, false);
  assert.equal(drift.collections.users.differingRecords, 1);
  assert.deepEqual(drift.mismatches, ['users']);

  const missing = await inspectCoreProjection({ async query() { return { rows: [] }; }});
  assert.equal(missing.checked, false);
  assert.equal(missing.consistent, false);
  const invalid = await inspectCoreProjection({ async query() { return { rows: [{ state: { users: 'not-array' }, revision: 1 }] }; }});
  assert.equal(invalid.consistent, false);
  await assert.rejects(inspectCoreProjection(null), /query client is required/);
  console.log('PostgreSQL record-level core projection audit tests passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
