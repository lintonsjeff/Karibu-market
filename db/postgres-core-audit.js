'use strict';

const { project } = require('./relational-projection');
const COLLECTIONS = ['users', 'businesses', 'listings', 'sessions'];

function stable(value) {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}
function same(a, b) { return JSON.stringify(stable(a)) === JSON.stringify(stable(b)); }
function mapById(rows) { return new Map(rows.map(row => [String(row.id), row])); }

async function inspectCoreProjection(client) {
  if (!client || typeof client.query !== 'function') throw new TypeError('A PostgreSQL-compatible query client is required.');
  const stateResult = await client.query('SELECT state, revision FROM karibu_app_state WHERE id=1');
  if (!stateResult.rows?.[0]) return { checked: false, consistent: false, reason: 'The Karibu runtime-state row is missing.', collections: {} };
  const state = stateResult.rows[0].state;
  let expected;
  try { expected = project(state); }
  catch (error) { return { checked: true, consistent: false, reason: `Authoritative state cannot be projected: ${error.message}`, collections: {} }; }

  const queries = {
    users: 'SELECT id,name,email,email_normalized,role,password_hash,salt,created_at,updated_at,email_verified,email_verified_at,account_status,suspended_at,legacy_payload FROM users',
    businesses: 'SELECT id,owner_id,name,country_code,currency_code,legacy_payload FROM businesses',
    listings: 'SELECT id,business_id,title,country_code,currency_code,legacy_payload FROM listings',
    sessions: 'SELECT id,user_id,token_hash,expires_at,legacy_payload FROM user_sessions'
  };
  const actual = {};
  for (const [name, sql] of Object.entries(queries)) actual[name] = (await client.query(sql)).rows || [];

  const fields = {
    users: ['id','name','email','email_normalized','role','password_hash','salt','created_at','updated_at','email_verified','email_verified_at','account_status','suspended_at','legacy_payload'],
    businesses: ['id','owner_id','name','country_code','currency_code','legacy_payload'],
    listings: ['id','business_id','title','country_code','currency_code','legacy_payload'],
    sessions: ['id','user_id','token_hash','expires_at','legacy_payload']
  };
  const collections = {};
  const mismatches = [];
  for (const name of COLLECTIONS) {
    const expectedRows = expected[name];
    const actualRows = actual[name];
    const expectedMap = mapById(expectedRows);
    const actualMap = mapById(actualRows);
    const missing = [...expectedMap.keys()].filter(id => !actualMap.has(id)).length;
    const unexpected = [...actualMap.keys()].filter(id => !expectedMap.has(id)).length;
    let differingRecords = 0;
    for (const [id, expectedRow] of expectedMap) {
      const actualRow = actualMap.get(id);
      if (actualRow && !fields[name].every(field => same(expectedRow[field], actualRow[field]))) differingRecords++;
    }
    const result = { stateCount: expectedRows.length, relationalCount: actualRows.length, missing, unexpected, differingRecords };
    result.consistent = missing === 0 && unexpected === 0 && differingRecords === 0;
    collections[name] = result;
    if (!result.consistent) mismatches.push(name);
  }
  return {
    checked: true,
    consistent: mismatches.length === 0,
    sourceRevision: stateResult.rows[0].revision == null ? null : String(stateResult.rows[0].revision),
    collections,
    mismatches,
    limitations: [
      'This is a read-only record-level comparison of core normalized projections against the authoritative JSONB state.',
      'JSONB remains authoritative for marketplace-wide state; this audit does not authorize a production cutover.',
      'Run against a quiescent database or during a maintenance window to avoid observing concurrent writes between queries.',
      'A live end-to-end integration test and a verified provider backup/restore remain required.'
    ]
  };
}

module.exports = { COLLECTIONS, inspectCoreProjection };
