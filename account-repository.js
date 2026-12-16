'use strict';
// Parameterized PostgreSQL account/session repository. The HTTP API still uses
// the legacy in-memory account model; these methods are the tested SQL boundary
// for the staged authentication cutover.
function createAccountRepository(client) {
  if (!client || typeof client.query !== 'function') throw new TypeError('A PostgreSQL-compatible query client is required.');
  const userColumns = 'id,name,email,email_normalized,role,password_hash,salt,created_at,updated_at,email_verified,email_verified_at,account_status,suspended_at,legacy_payload';
  async function transaction(work) {
    if (typeof client.transaction === 'function') return client.transaction(work);
    if (typeof client.connect !== 'function') return work(client);
    const connection = await client.connect();
    try {
      await connection.query('BEGIN');
      const result = await work(connection);
      await connection.query('COMMIT');
      return result;
    } catch (error) {
      try { await connection.query('ROLLBACK'); } catch (_) {}
      throw error;
    } finally { connection.release(); }
  }
  return {
    async createUserWithVerificationToken(user, { tokenHash, expiresAt }) {
      if (!user?.id || !user?.email || !user?.passwordHash || !user?.salt || !tokenHash || !expiresAt) {
        throw new TypeError('Complete user credentials and verification token details are required.');
      }
      return transaction(async tx => {
        const email = String(user.email).trim();
        const saved = await tx.query(`INSERT INTO users(id,name,email,email_normalized,role,password_hash,salt,created_at,updated_at,email_verified,email_verified_at,account_status,suspended_at,legacy_payload)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,FALSE,NULL,'active',NULL,$10::jsonb) RETURNING id,email,email_normalized,role,email_verified,account_status`,
          [user.id,user.name||'',email,email.toLowerCase(),user.role||'customer',user.passwordHash,user.salt,user.createdAt||new Date(),user.updatedAt||new Date(),JSON.stringify(user)]);
        if (!saved.rowCount) throw new Error('Account creation did not return a user.');
        await tx.query('INSERT INTO email_verification_tokens(token_hash,user_id,expires_at) VALUES($1,$2,$3)', [tokenHash,user.id,expiresAt]);
        return saved.rows[0];
      });
    },
    async deleteUnverifiedUser(userId) {
      const r = await client.query(`DELETE FROM users WHERE id=$1 AND email_verified=FALSE RETURNING id`, [userId]);
      return r.rowCount || 0;
    },
    async replaceVerificationToken(userId, { tokenHash, expiresAt }) {
      if (!userId || !tokenHash || !expiresAt) throw new TypeError('User id, token hash and expiry are required.');
      return transaction(async tx => {
        await tx.query('DELETE FROM email_verification_tokens WHERE user_id=$1', [userId]);
        const r = await tx.query('INSERT INTO email_verification_tokens(token_hash,user_id,expires_at) VALUES($1,$2,$3) RETURNING token_hash,user_id,expires_at', [tokenHash,userId,expiresAt]);
        return r.rows?.[0] || null;
      });
    },
    async deleteVerificationToken(tokenHash) {
      if (!tokenHash) return 0;
      const r = await client.query('DELETE FROM email_verification_tokens WHERE token_hash=$1', [tokenHash]);
      return r.rowCount || 0;
    },
    async verifyEmailToken(tokenHash, now = new Date()) {
      if (!tokenHash) return null;
      return transaction(async tx => {
        const consumed = await tx.query('DELETE FROM email_verification_tokens WHERE token_hash=$1 AND expires_at>$2 RETURNING user_id', [tokenHash,now]);
        const userId = consumed.rows?.[0]?.user_id;
        if (!userId) return null;
        const verified = await tx.query(`UPDATE users SET email_verified=TRUE,email_verified_at=$2,updated_at=NOW() WHERE id=$1 AND account_status='active' RETURNING id,email_verified,email_verified_at`, [userId,now]);
        return verified.rows?.[0] || null;
      });
    },
    async createVerifiedUserSession({ id, userId, tokenHash, expiresAt, legacyPayload = {} }) {
      if (!id || !userId || !tokenHash || !expiresAt) throw new TypeError('Session id, userId, tokenHash and expiry are required.');
      const r = await client.query(`INSERT INTO user_sessions(id,user_id,token_hash,expires_at,legacy_payload)
        SELECT $1,id,$3,$4,$5::jsonb FROM users WHERE id=$2 AND account_status='active' AND email_verified=TRUE
        RETURNING id,user_id,token_hash,expires_at`, [id,userId,tokenHash,expiresAt,JSON.stringify(legacyPayload)]);
      return r.rows?.[0] || null;
    },
    async findUserById(id) {
      const r = await client.query(`SELECT ${userColumns} FROM users WHERE id=$1 LIMIT 1`, [id]);
      return r.rows?.[0] || null;
    },
    async findUserByEmail(email) {
      const normalized = String(email || '').trim().toLowerCase();
      if (!normalized) return null;
      const r = await client.query(`SELECT ${userColumns} FROM users WHERE email_normalized=$1 LIMIT 1`, [normalized]);
      return r.rows?.[0] || null;
    },
    async saveUser(user) {
      if (!user?.id || !user?.email || !user?.passwordHash || !user?.salt) throw new TypeError('User id, email, password hash and salt are required.');
      const email = String(user.email).trim();
      const normalized = email.toLowerCase();
      const r = await client.query(`INSERT INTO users(id,name,email,email_normalized,role,password_hash,salt,created_at,updated_at,email_verified,email_verified_at,account_status,suspended_at,legacy_payload)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb)
        ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,email_normalized=EXCLUDED.email_normalized,role=EXCLUDED.role,password_hash=EXCLUDED.password_hash,salt=EXCLUDED.salt,updated_at=EXCLUDED.updated_at,email_verified=EXCLUDED.email_verified,email_verified_at=EXCLUDED.email_verified_at,account_status=EXCLUDED.account_status,suspended_at=EXCLUDED.suspended_at,legacy_payload=EXCLUDED.legacy_payload
        RETURNING ${userColumns}`, [user.id,user.name||'',email,normalized,user.role||'customer',user.passwordHash,user.salt,user.createdAt||new Date(),user.updatedAt||new Date(),!!user.emailVerified,user.emailVerifiedAt||null,user.accountStatus||'active',user.suspendedAt||null,JSON.stringify(user)]);
      return r.rows?.[0] || null;
    },
    async listAdminUsers({ query = '', status = '', limit = 500 } = {}) {
      const q = String(query || '').trim().toLowerCase();
      const safeLimit = Math.max(1, Math.min(500, Number(limit) || 500));
      const values = [safeLimit];
      let where = '';
      if (q) { values.push(`%${q}%`); where += ` AND (LOWER(name) LIKE $${values.length} OR email_normalized LIKE $${values.length})`; }
      if (status) { if (!['active','suspended'].includes(status)) throw new TypeError('Invalid account status filter.'); values.push(status); where += ` AND account_status=$${values.length}`; }
      const r = await client.query(`SELECT id,name,email,role,email_verified,account_status,created_at,suspended_at FROM users WHERE TRUE${where} ORDER BY created_at DESC NULLS LAST LIMIT $1`, values);
      return r.rows || [];
    },
    async listAccountAudit(limit = 300) {
      const safeLimit = Math.max(1, Math.min(1000, Number(limit) || 300));
      const r = await client.query('SELECT id,actor_id,action,target_user_id,details,created_at FROM account_audit_events ORDER BY created_at DESC LIMIT $1', [safeLimit]);
      return r.rows || [];
    },
    async updateUserRole(userId, role, audit = null) {
      if (!['customer','seller','admin'].includes(role)) throw new TypeError('Role must be customer, seller or admin.');
      if (!userId) throw new TypeError('User id is required.');
      return transaction(async tx => {
        // Serialize role transitions so concurrent demotions cannot remove every admin.
        await tx.query('SELECT pg_advisory_xact_lock($1)', [731928411]);
        const current = await tx.query('SELECT id,role,email_verified,account_status FROM users WHERE id=$1 FOR UPDATE', [userId]);
        const existing = current.rows?.[0];
        if (!existing) return null;
        if (role === 'admin' && (!existing.email_verified || existing.account_status !== 'active')) {
          const error = new Error('Only active, email-verified accounts can become administrators.'); error.code = 'ADMIN_REQUIRES_VERIFIED_ACTIVE'; throw error;
        }
        if (existing.role === 'admin' && role !== 'admin' && existing.account_status === 'active') {
          const admins = await tx.query("SELECT COUNT(*)::int AS count FROM users WHERE role='admin' AND account_status='active'");
          if (Number(admins.rows?.[0]?.count || 0) <= 1) { const error = new Error('The last active administrator cannot be demoted.'); error.code = 'LAST_ACTIVE_ADMIN'; throw error; }
        }
        const changedAt = audit?.createdAt || new Date();
        const r = await tx.query(`UPDATE users SET role=$2,updated_at=NOW(),legacy_payload=COALESCE(legacy_payload,'{}'::jsonb) || jsonb_build_object('role',$2::text) WHERE id=$1 RETURNING id,role`, [userId,role]);
        if (r.rowCount && audit?.id && audit?.action) await tx.query('INSERT INTO account_audit_events(id,actor_id,action,target_user_id,details,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6)', [audit.id,audit.actorId||null,audit.action,userId,JSON.stringify(audit.details||{}),changedAt]);
        return r.rows?.[0] || null;
      });
    },
    async updateAccountStatus(userId, status, suspendedAt = null, audit = null) {
      if (!['active','suspended'].includes(status)) throw new TypeError('Account status must be active or suspended.');
      return transaction(async tx => {
        const current = await tx.query('SELECT id,role,account_status FROM users WHERE id=$1 FOR UPDATE', [userId]);
        const existing = current.rows?.[0];
        if (!existing) return null;
        if (status === 'suspended' && existing.role === 'admin' && existing.account_status !== 'suspended') {
          const admins = await tx.query("SELECT COUNT(*)::int AS count FROM users WHERE role='admin' AND account_status='active'");
          if (Number(admins.rows?.[0]?.count || 0) <= 1) { const error = new Error('The last active administrator cannot be suspended.'); error.code = 'LAST_ACTIVE_ADMIN'; throw error; }
        }
        const changedAt = new Date();
        const reason = String(audit?.details?.reason || '').slice(0,500);
        const r = await tx.query(`UPDATE users SET account_status=$2,suspended_at=$3,updated_at=NOW(),legacy_payload=COALESCE(legacy_payload,'{}'::jsonb) || jsonb_build_object('accountStatus',$2::text,'suspendedAt',$3::text,'statusReason',$4::text,'statusUpdatedAt',$5::text,'statusUpdatedBy',$6::text) WHERE id=$1 RETURNING id,account_status,suspended_at`, [userId,status,status==='suspended'?(suspendedAt||changedAt):null,reason,changedAt.toISOString(),audit?.actorId||'']);
        if (status === 'suspended' && r.rowCount) await tx.query('DELETE FROM user_sessions WHERE user_id=$1', [userId]);
        if (r.rowCount && audit?.id && audit?.action) await tx.query('INSERT INTO account_audit_events(id,actor_id,action,target_user_id,details,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6)', [audit.id,audit.actorId||null,audit.action,userId,JSON.stringify(audit.details||{}),audit.createdAt||new Date()]);
        return r.rows?.[0] || null;
      });
    },
    async markEmailVerified(userId, verifiedAt = new Date()) {
      return transaction(async tx => {
        const r = await tx.query(`UPDATE users SET email_verified=TRUE,email_verified_at=$2,updated_at=NOW() WHERE id=$1 RETURNING id,email_verified,email_verified_at`, [userId,verifiedAt]);
        if (r.rowCount) await tx.query('DELETE FROM email_verification_tokens WHERE user_id=$1', [userId]);
        return r.rows?.[0] || null;
      });
    },
    async replacePasswordResetToken(userId, { tokenHash, expiresAt }) {
      if (!userId || !tokenHash || !expiresAt) throw new TypeError('User id, token hash and expiry are required.');
      return transaction(async tx => {
        const active = await tx.query("SELECT id FROM users WHERE id=$1 AND account_status='active'", [userId]);
        if (!active.rowCount) return null;
        await tx.query('DELETE FROM password_reset_tokens WHERE user_id=$1', [userId]);
        const inserted = await tx.query('INSERT INTO password_reset_tokens(token_hash,user_id,expires_at) VALUES($1,$2,$3) RETURNING token_hash,user_id,expires_at', [tokenHash,userId,expiresAt]);
        return inserted.rows?.[0] || null;
      });
    },
    async completePasswordReset({ tokenHash, passwordHash, salt, now = new Date() }) {
      if (!tokenHash || !passwordHash || !salt) throw new TypeError('Token hash, password hash and salt are required.');
      return transaction(async tx => {
        const consumed = await tx.query('DELETE FROM password_reset_tokens WHERE token_hash=$1 AND expires_at>$2 RETURNING user_id', [tokenHash, now]);
        const userId = consumed.rows?.[0]?.user_id;
        if (!userId) return null;
        const changedAt = new Date(now).toISOString();
        const updated = await tx.query(`UPDATE users SET password_hash=$2,salt=$3,updated_at=NOW(),legacy_payload=jsonb_set(COALESCE(legacy_payload,'{}'::jsonb),'{passwordChangedAt}',to_jsonb($4::text),TRUE) WHERE id=$1 AND account_status='active' RETURNING id`, [userId,passwordHash,salt,changedAt]);
        if (!updated.rowCount) throw new Error('The account is unavailable; password reset was rolled back.');
        await tx.query('DELETE FROM user_sessions WHERE user_id=$1', [userId]);
        return { userId };
      });
    },
    async findActiveSessionUser(tokenHash, now = new Date()) {
      if (!tokenHash) return null;
      const r = await client.query(`SELECT u.id,u.name,u.email,u.email_normalized,u.role,u.password_hash,u.salt,u.created_at,u.updated_at,u.email_verified,u.email_verified_at,u.account_status,u.suspended_at,u.legacy_payload AS user_legacy_payload,s.id AS session_id,s.expires_at FROM user_sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>$2 AND u.account_status='active' AND u.email_verified=TRUE LIMIT 1`, [tokenHash, now]);
      return r.rows?.[0] || null;
    },
    async createSession({ id, userId, tokenHash, expiresAt, legacyPayload = {} }) {
      if (!id || !userId || !tokenHash || !expiresAt) throw new TypeError('Session id, userId, tokenHash and expiresAt are required.');
      const r = await client.query('INSERT INTO user_sessions(id,user_id,token_hash,expires_at,legacy_payload) VALUES($1,$2,$3,$4,$5::jsonb) RETURNING id,user_id,token_hash,expires_at', [id,userId,tokenHash,expiresAt,JSON.stringify(legacyPayload)]);
      return r.rows?.[0] || null;
    },
    async revokeSessionByTokenHash(tokenHash) { const r = await client.query('DELETE FROM user_sessions WHERE token_hash=$1', [tokenHash]); return r.rowCount || 0; },
    async revokeAllUserSessions(userId) { const r = await client.query('DELETE FROM user_sessions WHERE user_id=$1', [userId]); return r.rowCount || 0; },
    async deleteExpiredSessions(now = new Date()) { const r = await client.query('DELETE FROM user_sessions WHERE expires_at<=$1', [now]); return r.rowCount || 0; },
    async putOneTimeToken(kind, { tokenHash, userId, expiresAt }) {
      const table = kind === 'verification' ? 'email_verification_tokens' : kind === 'password_reset' ? 'password_reset_tokens' : null;
      if (!table) throw new TypeError('Unsupported one-time token kind.');
      if (!tokenHash || !userId || !expiresAt) throw new TypeError('Token hash, user id and expiry are required.');
      const r = await client.query(`INSERT INTO ${table}(token_hash,user_id,expires_at) VALUES($1,$2,$3) ON CONFLICT(token_hash) DO UPDATE SET user_id=EXCLUDED.user_id,expires_at=EXCLUDED.expires_at RETURNING token_hash,user_id,expires_at`, [tokenHash,userId,expiresAt]);
      return r.rows?.[0] || null;
    },
    async deleteOneTimeToken(kind, tokenHash) {
      const table = kind === 'verification' ? 'email_verification_tokens' : kind === 'password_reset' ? 'password_reset_tokens' : null;
      if (!table) throw new TypeError('Unsupported one-time token kind.');
      if (!tokenHash) return 0;
      const r = await client.query(`DELETE FROM ${table} WHERE token_hash=$1`, [tokenHash]);
      return r.rowCount || 0;
    },
    async consumeOneTimeToken(kind, tokenHash, now = new Date()) {
      const table = kind === 'verification' ? 'email_verification_tokens' : kind === 'password_reset' ? 'password_reset_tokens' : null;
      if (!table) throw new TypeError('Unsupported one-time token kind.');
      const r = await client.query(`DELETE FROM ${table} WHERE token_hash=$1 AND expires_at>$2 RETURNING user_id,expires_at`, [tokenHash,now]);
      return r.rows?.[0] || null;
    },
    async writeAuditEvent({ id, actorId = null, action, targetUserId = null, details = {}, createdAt = new Date() }) {
      if (!id || !action) throw new TypeError('Audit event id and action are required.');
      const r = await client.query('INSERT INTO account_audit_events(id,actor_id,action,target_user_id,details,created_at) VALUES($1,$2,$3,$4,$5::jsonb,$6) RETURNING id,actor_id,action,target_user_id,details,created_at', [id,actorId,action,targetUserId,JSON.stringify(details),createdAt]);
      return r.rows?.[0] || null;
    }
  };
}
module.exports = { createAccountRepository };
