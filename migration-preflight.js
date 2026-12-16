'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const { project } = require('./relational-projection');
function stableId(record, index) {
  if (record && typeof record === 'object' && !Array.isArray(record) && record.id != null) return String(record.id);
  return `row_${index}_${crypto.createHash('sha256').update(JSON.stringify(record)).digest('hex').slice(0, 16)}`;
}
function inspectMigration(raw) {
  let state;
  try { state = JSON.parse(raw); } catch { throw new Error('Source is not valid JSON.'); }
  if (!state || Array.isArray(state) || typeof state !== 'object') throw new Error('Store root must be a JSON object.');
  const collections = {}; const errors = []; const warnings = [];
  for (const [name, records] of Object.entries(state)) {
    if (!Array.isArray(records)) { errors.push(`Collection ${name} is not an array.`); continue; }
    const seen = new Set();
    for (let i = 0; i < records.length; i++) {
      const id = stableId(records[i], i);
      if (seen.has(id)) errors.push(`Duplicate ID in ${name}: ${id}.`);
      seen.add(id);
      if (!records[i] || typeof records[i] !== 'object' || Array.isArray(records[i])) errors.push(`Invalid record in ${name} at index ${i}: expected an object.`);
    }
    collections[name] = records.length;
  }
  if (errors.length) return { ok: false, collections, totalRecords: Object.values(collections).reduce((a,b)=>a+b,0), errors, warnings, sourceSha256: crypto.createHash('sha256').update(raw).digest('hex') };
  const userIds = new Set((state.users || []).map(x => String(x.id)));
  const businessIds = new Set((state.businesses || []).map(x => String(x.id)));
  let orphanBusinessOwners = 0; let orphanListings = 0;
  for (const b of state.businesses || []) { const owner = b.ownerId || b.userId; if (owner && !userIds.has(String(owner))) orphanBusinessOwners++; }
  for (const l of state.listings || []) { if (l.businessId && !businessIds.has(String(l.businessId))) orphanListings++; }
  if (orphanBusinessOwners) warnings.push(`${orphanBusinessOwners} business records reference owners not present in users.`);
  if (orphanListings) warnings.push(`${orphanListings} listings reference businesses not present in businesses.`);
  let projected;
  try { projected = project(state); }
  catch (error) { errors.push(`Core relational projection check: ${error.message}`); }
  if (projected) {
    const droppedBusinesses = (state.businesses || []).length - projected.businesses.length;
    const droppedListings = (state.listings || []).length - projected.listings.length;
    if (droppedBusinesses || droppedListings) warnings.push(`Core projection omits ${droppedBusinesses} business and ${droppedListings} listing records without usable IDs.`);
  }
  return { ok: errors.length === 0, collections, totalRecords: Object.values(collections).reduce((a,b)=>a+b,0), coreProjection: projected ? { users: projected.users.length, businesses: projected.businesses.length, listings: projected.listings.length, sessions: projected.sessions.length } : null, errors, warnings, sourceSha256: crypto.createHash('sha256').update(raw).digest('hex') };
}
function inspectFile(file) { return inspectMigration(fs.readFileSync(file, 'utf8')); }
module.exports = { inspectMigration, inspectFile, stableId };
