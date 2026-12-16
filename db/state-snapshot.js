'use strict';
const crypto = require('node:crypto');
const FORMAT = 'karibu-postgres-state-snapshot-v1';
function validateState(state) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new Error('Snapshot state must be a JSON object.');
  for (const [name, value] of Object.entries(state)) {
    if (!Array.isArray(value)) throw new Error(`Snapshot collection "${name}" must be an array.`);
  }
  return state;
}
function createSnapshot(state, createdAt = new Date().toISOString()) {
  validateState(state);
  const stateJson = JSON.stringify(state);
  return { format: FORMAT, createdAt, sha256: crypto.createHash('sha256').update(stateJson).digest('hex'), state };
}
function parseSnapshot(raw) {
  let snapshot;
  try { snapshot = JSON.parse(raw); } catch (_) { throw new Error('Snapshot file is not valid JSON.'); }
  if (!snapshot || snapshot.format !== FORMAT || typeof snapshot.sha256 !== 'string') throw new Error('Unsupported or incomplete Karibu snapshot format.');
  validateState(snapshot.state);
  const actual = crypto.createHash('sha256').update(JSON.stringify(snapshot.state)).digest('hex');
  if (actual !== snapshot.sha256) throw new Error('Snapshot checksum mismatch; refusing restore.');
  return snapshot;
}
module.exports = { FORMAT, validateState, createSnapshot, parseSnapshot };
