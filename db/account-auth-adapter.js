'use strict';
// Bridges the normalized PostgreSQL session repository to the legacy user shape
// expected by existing API handlers. This is deliberately an adapter only:
// routes are not switched to it until the asynchronous route migration is complete.
function mapSessionUser(row) {
  if (!row || !row.id || row.account_status !== 'active' || row.email_verified !== true) return null;
  let legacy = row.user_legacy_payload;
  if (typeof legacy === 'string') {
    try { legacy = JSON.parse(legacy); } catch (_) { legacy = {}; }
  }
  if (!legacy || typeof legacy !== 'object' || Array.isArray(legacy)) legacy = {};
  return {
    ...legacy,
    id: row.id,
    name: row.name ?? legacy.name ?? '',
    email: row.email ?? legacy.email ?? '',
    role: row.role ?? legacy.role ?? 'customer',
    passwordHash: row.password_hash ?? legacy.passwordHash ?? '',
    salt: row.salt ?? legacy.salt ?? '',
    createdAt: row.created_at ?? legacy.createdAt ?? null,
    updatedAt: row.updated_at ?? legacy.updatedAt ?? null,
    emailVerified: row.email_verified === true,
    emailVerifiedAt: row.email_verified_at ?? null,
    accountStatus: row.account_status,
    suspendedAt: row.suspended_at ?? null
  };
}

function createAccountAuthAdapter(repository) {
  if (!repository || typeof repository.findActiveSessionUser !== 'function') {
    throw new TypeError('An account repository with findActiveSessionUser() is required.');
  }
  return {
    async resolveUser(tokenHash, now = new Date()) {
      if (typeof tokenHash !== 'string' || !tokenHash.trim()) return null;
      const row = await repository.findActiveSessionUser(tokenHash, now);
      return mapSessionUser(row);
    }
  };
}

module.exports = { createAccountAuthAdapter, mapSessionUser };
