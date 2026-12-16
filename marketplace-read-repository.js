'use strict';
// Read-only normalized marketplace repository. JSONB legacy_payload preserves
// the complete public object shape during the staged API migration.
function createMarketplaceReadRepository(client) {
  if (!client || typeof client.query !== 'function') throw new TypeError('A PostgreSQL-compatible query client is required.');
  function pageOptions(options = {}) {
    const limit = Number(options.limit ?? 100);
    const offset = Number(options.offset ?? 0);
    if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new TypeError('Page limit must be an integer from 1 to 200.');
    if (!Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new TypeError('Page offset must be a non-negative integer no greater than 1000000.');
    return { limit, offset };
  }
  function filters(options, kind) {
    const values = [];
    const clauses = [];
    const add = (sql, value) => { values.push(value); clauses.push(sql.replace('?', `$${values.length}`)); };
    const countryCode = String(options.countryCode || '').trim().toUpperCase();
    if (countryCode) {
      if (!/^[A-Z]{2}$/.test(countryCode)) throw new TypeError('Country code must contain exactly two letters.');
      add('country_code = ?', countryCode);
    }
    const query = String(options.query || '').trim();
    if (query) {
      if (query.length > 120) throw new TypeError('Search query must be 120 characters or fewer.');
      add(kind === 'business' ? 'name ILIKE ?' : 'title ILIKE ?', `%${query.replace(/[\\%_]/g, '\\$&')}%`);
    }
    const area = String(options.area || '').trim();
    if (area) {
      if (area.length > 100) throw new TypeError('Area must be 100 characters or fewer.');
      if (kind === 'business') {
        values.push(`%${area.replace(/[\\%_]/g, '\\$&')}%`);
        const parameter = `$${values.length}`;
        clauses.push(`(COALESCE(legacy_payload->>'area', '') ILIKE ${parameter} OR EXISTS (SELECT 1 FROM business_profiles bp WHERE bp.business_id = businesses.id AND COALESCE(bp.area, '') ILIKE ${parameter}) OR EXISTS (SELECT 1 FROM business_branches br WHERE br.business_id = businesses.id AND COALESCE(br.area, '') ILIKE ${parameter}))`);
      }
      else {
        values.push(`%${area.replace(/[\\%_]/g, '\\$&')}%`);
        const parameter = `$${values.length}`;
        clauses.push(`(COALESCE(legacy_payload->>'area', '') ILIKE ${parameter} OR EXISTS (SELECT 1 FROM businesses b WHERE b.id = listings.business_id AND COALESCE(b.legacy_payload->>'area', '') ILIKE ${parameter}))`);
      }
    }
    if (kind === 'listing' && options.businessId) add('business_id = ?', String(options.businessId));
    return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', values };
  }
  async function list(table, kind, options = {}) {
    const { limit, offset } = pageOptions(options);
    const f = filters(options, kind);
    const values = [...f.values, limit, offset];
    const sql = `SELECT id, legacy_payload FROM ${table} ${f.where} ORDER BY id ASC LIMIT $${values.length - 1} OFFSET $${values.length}`;
    const result = await client.query(sql, values);
    return (result.rows || []).map(row => row.legacy_payload && typeof row.legacy_payload === 'object'
      ? row.legacy_payload
      : null).filter(Boolean);
  }
  async function listBranches(options = {}) {
    const { limit, offset } = pageOptions(options);
    const values = []; const clauses = [];
    const add = (sql, value) => { values.push(value); clauses.push(sql.replace('?', `$${values.length}`)); };
    const businessId = String(options.businessId || '').trim();
    if (businessId) add('br.business_id = ?', businessId);
    const area = String(options.area || '').trim();
    if (area) { if (area.length > 100) throw new TypeError('Area must be 100 characters or fewer.'); add("COALESCE(br.area, '') ILIKE ?", `%${area.replace(/[\\%_]/g, '\\$&')}%`); }
    const query = String(options.query || '').trim();
    if (query) { if (query.length > 120) throw new TypeError('Search query must be 120 characters or fewer.'); values.push(`%${query.replace(/[\\%_]/g, '\\$&')}%`); const parameter = `$${values.length}`; clauses.push(`(br.name ILIKE ${parameter} OR COALESCE(br.address, '') ILIKE ${parameter} OR COALESCE(br.area, '') ILIKE ${parameter})`); }
    const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
    values.push(limit, offset);
    const sql = `SELECT br.id, br.business_id, br.legacy_payload, b.name AS business_name, bp.category AS business_category FROM business_branches br JOIN businesses b ON b.id = br.business_id LEFT JOIN business_profiles bp ON bp.business_id = b.id ${where} ORDER BY br.id ASC LIMIT $${values.length - 1} OFFSET $${values.length}`;
    const result = await client.query(sql, values);
    return (result.rows || []).map(row => ({ ...(row.legacy_payload && typeof row.legacy_payload === 'object' ? row.legacy_payload : {}), businessId: row.legacy_payload?.businessId || row.legacy_payload?.business_id || row.business_id, businessName: row.business_name, businessCategory: row.business_category }));
  }
  return {
    listBusinesses(options = {}) { return list('businesses', 'business', options); },
    listListings(options = {}) { return list('listings', 'listing', options); },
    listBranches(options = {}) { return listBranches(options); }
  };
}
module.exports = { createMarketplaceReadRepository };
