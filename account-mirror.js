'use strict';
// Convert a normalized PostgreSQL account row into the legacy account shape
// consumed by marketplace routes. Keep unknown legacy profile fields intact.
function toLegacyAccount(row) {
  if (!row || !row.id) return null;
  const payload = row.legacy_payload && typeof row.legacy_payload === 'object' ? row.legacy_payload : {};
  return {
    ...payload,
    id: row.id,
    name: row.name ?? payload.name ?? '',
    email: row.email ?? payload.email ?? '',
    role: row.role ?? payload.role ?? 'customer',
    salt: row.salt ?? payload.salt,
    passwordHash: row.password_hash ?? payload.passwordHash,
    emailVerified: row.email_verified === undefined ? !!payload.emailVerified : !!row.email_verified,
    emailVerifiedAt: row.email_verified_at ?? payload.emailVerifiedAt ?? null,
    accountStatus: row.account_status ?? payload.accountStatus ?? 'active',
    suspendedAt: row.suspended_at ?? payload.suspendedAt ?? null,
    createdAt: row.created_at ?? payload.createdAt ?? null,
    updatedAt: row.updated_at ?? payload.updatedAt ?? null
  };
}
function upsertLegacyAccount(users, row) {
  if (!Array.isArray(users)) throw new TypeError('Users collection must be an array.');
  const account = toLegacyAccount(row);
  if (!account) return null;
  const index = users.findIndex(user => user.id === account.id);
  if (index < 0) users.push(account);
  else users[index] = { ...users[index], ...account };
  return users[index < 0 ? users.length - 1 : index];
}
module.exports = { toLegacyAccount, upsertLegacyAccount };
