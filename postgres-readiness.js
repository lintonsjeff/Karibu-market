'use strict';

const REQUIRED_TABLES = [
  'karibu_app_state',
  'users',
  'user_sessions',
  'email_verification_tokens',
  'password_reset_tokens',
  'account_audit_events',
  'businesses',
  'listings'
];

async function inspectPostgresReadiness(client) {
  if (!client || typeof client.query !== 'function') {
    throw new TypeError('A PostgreSQL-compatible query client is required.');
  }

  const tableResult = await client.query(
    `SELECT name, to_regclass('public.' || name) IS NOT NULL AS present
     FROM unnest($1::text[]) AS name`,
    [REQUIRED_TABLES]
  );
  const tables = Object.fromEntries((tableResult.rows || []).map(row => [row.name, !!row.present]));
  for (const name of REQUIRED_TABLES) if (!(name in tables)) tables[name] = false;

  let state = { present: false, revision: null, updatedAt: null };
  if (tables.karibu_app_state) {
    const stateResult = await client.query(
      'SELECT revision, updated_at FROM karibu_app_state WHERE id=1'
    );
    const row = stateResult.rows?.[0];
    state = {
      present: !!row,
      revision: row?.revision ?? null,
      updatedAt: row?.updated_at ?? null
    };
  }

  const missingTables = REQUIRED_TABLES.filter(name => !tables[name]);
  const ready = missingTables.length === 0 && state.present;
  return {
    ready,
    mode: 'postgres',
    tables,
    missingTables,
    state,
    limitations: [
      'This is a schema and runtime-state preflight, not a live application integration test.',
      'Most marketplace collections still use the JSONB runtime document; normalized relational tables are not yet authoritative for all marketplace data.'
    ]
  };
}

module.exports = { REQUIRED_TABLES, inspectPostgresReadiness };
