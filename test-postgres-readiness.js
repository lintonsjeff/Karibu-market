'use strict';
const assert = require('node:assert/strict');
const { REQUIRED_TABLES, inspectPostgresReadiness } = require('../db/postgres-readiness');

async function run() {
  const calls = [];
  const complete = {
    async query(sql, params) {
      calls.push({ sql, params });
      if (sql.includes('to_regclass')) return { rows: REQUIRED_TABLES.map(name => ({ name, present: true })) };
      if (sql.includes('FROM karibu_app_state')) return { rows: [{ revision: '12', updated_at: '2026-12-09T00:00:00Z' }] };
      throw new Error('Unexpected query');
    }
  };
  const report = await inspectPostgresReadiness(complete);
  assert.equal(report.ready, true);
  assert.equal(report.mode, 'postgres');
  assert.equal(report.state.revision, '12');
  assert.deepEqual(report.missingTables, []);
  assert.equal(calls.length, 2);
  assert.ok(report.limitations.length >= 1);

  const incomplete = {
    async query(sql) {
      if (sql.includes('to_regclass')) return { rows: REQUIRED_TABLES.map(name => ({ name, present: name !== 'listings' })) };
      if (sql.includes('FROM karibu_app_state')) return { rows: [] };
      throw new Error('Unexpected query');
    }
  };
  const failed = await inspectPostgresReadiness(incomplete);
  assert.equal(failed.ready, false);
  assert.ok(failed.missingTables.includes('listings'));
  assert.equal(failed.state.present, false);
  await assert.rejects(inspectPostgresReadiness(null), /query client is required/);
  console.log('PostgreSQL readiness tests passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; });
