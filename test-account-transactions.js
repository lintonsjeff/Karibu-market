'use strict';
const assert = require('node:assert/strict');
const { createAccountRepository } = require('../db/account-repository');
function poolFor({ failUpdate = false } = {}) {
  const log = [];
  const pool = { async query(sql, values = []) { log.push({ sql, values }); if (sql.startsWith('INSERT INTO user_sessions')) return { rows: [], rowCount: 0 }; if (sql.startsWith('DELETE FROM users WHERE')) return { rows: [{ id: values[0] }], rowCount: 1 }; if (sql.startsWith('DELETE FROM email_verification_tokens WHERE token_hash')) return { rows: [], rowCount: 1 }; throw new Error('Unexpected pool-level query'); }, async connect() { return {
    async query(sql, values = []) {
      log.push({ sql, values });
      if (sql === 'BEGIN' || sql === 'COMMIT' || sql === 'ROLLBACK') return { rows: [], rowCount: 0 };
      if (sql.startsWith('INSERT INTO users(')) return { rows: [{ id: values[0], email: values[2], account_status: 'active' }], rowCount: 1 };
      if (sql.startsWith('INSERT INTO email_verification_tokens')) return { rows: [{ user_id: values[1], token_hash: values[0] }], rowCount: 1 }; if (sql.startsWith('DELETE FROM email_verification_tokens WHERE user_id')) return { rows: [], rowCount: 0 }; if (sql.startsWith('DELETE FROM email_verification_tokens WHERE token_hash')) return { rows: [{ user_id: 'u1' }], rowCount: 1 };
      if (sql.startsWith('DELETE FROM password_reset_tokens')) return { rows: [{ user_id: 'u1' }], rowCount: 1 };
      if (sql.startsWith('UPDATE users SET password_hash')) {
        if (failUpdate) throw new Error('simulated database failure');
        return { rows: [{ id: 'u1' }], rowCount: 1 };
      }
      if (sql.startsWith('SELECT id,role,account_status FROM users')) return { rows: [{ id: 'u1', role: 'customer', account_status: 'active' }], rowCount: 1 };
      if (sql.startsWith('UPDATE users SET account_status')) return { rows: [{ id: 'u1', account_status: values[1] }], rowCount: 1 };
      if (sql.startsWith('UPDATE users SET email_verified')) return { rows: [{ id: 'u1', email_verified: true }], rowCount: 1 };
      return { rows: [], rowCount: 1 };
    }, release() { log.push({ sql: 'RELEASE' }); }
  }; } };
  return { pool, log };
}
(async () => {
  const { pool, log } = poolFor();
  const created = await createAccountRepository(pool).createUserWithVerificationToken({ id: 'u-new', name: 'New User', email: 'new@example.com', passwordHash: 'hash', salt: 'salt' }, { tokenHash: 'verify-hash', expiresAt: new Date(Date.now() + 86400000) });
  assert.equal(created.id, 'u-new');
  assert.equal(log[0].sql, 'BEGIN');
  assert(log.some(x => x.sql.startsWith('INSERT INTO email_verification_tokens')));
  assert(log.some(x => x.sql === 'COMMIT'));

  const { pool: loginPool, log: loginLog } = poolFor();
  const loginRepo = createAccountRepository(loginPool);
  const session = await loginRepo.createVerifiedUserSession({ id: 's-new', userId: 'u1', tokenHash: 'session-hash', expiresAt: new Date(Date.now() + 86400000) });
  assert.equal(session, null); // mocked query has no matching verified account row
  assert(loginLog.some(x => x.sql.includes("account_status='active' AND email_verified=TRUE"))); 

  const repo = createAccountRepository(pool);
  const reset = await repo.completePasswordReset({ tokenHash: 'token-hash', passwordHash: 'new-hash', salt: 'new-salt' });
  assert.deepEqual(reset, { userId: 'u1' });
  assert.equal(log[0].sql, 'BEGIN');
  assert(log.some(x => x.sql.startsWith('DELETE FROM user_sessions')));
  assert.equal(log.at(-2).sql, 'COMMIT');
  assert.equal(log.at(-1).sql, 'RELEASE');

  const failed = poolFor({ failUpdate: true });
  const failedRepo = createAccountRepository(failed.pool);
  await assert.rejects(failedRepo.completePasswordReset({ tokenHash: 'token-hash', passwordHash: 'new-hash', salt: 'new-salt' }), /simulated database failure/);
  assert(failed.log.some(x => x.sql === 'ROLLBACK'));
  assert(!failed.log.some(x => x.sql === 'COMMIT'));

  const status = poolFor();
  await createAccountRepository(status.pool).updateAccountStatus('u1', 'suspended');
  assert.equal(status.log[0].sql, 'BEGIN');
  assert(status.log.some(x => x.sql.startsWith('DELETE FROM user_sessions')));
  assert(status.log.some(x => x.sql === 'COMMIT'));

  const verify = poolFor();
  await createAccountRepository(verify.pool).markEmailVerified('u1');
  assert(verify.log.some(x => x.sql.startsWith('DELETE FROM email_verification_tokens')));
  assert(verify.log.some(x => x.sql === 'COMMIT'));

  const registrationRepo = createAccountRepository(pool);
  const replaced = await registrationRepo.replaceVerificationToken('u1', { tokenHash: 'replacement-hash', expiresAt: new Date(Date.now() + 86400000) });
  assert.equal(replaced.token_hash, 'replacement-hash');
  assert(log.some(x => x.sql.startsWith('DELETE FROM email_verification_tokens WHERE user_id')));
  const verified = await registrationRepo.verifyEmailToken('replacement-hash');
  assert.equal(verified.email_verified, true);
  assert(log.some(x => x.sql.startsWith('DELETE FROM email_verification_tokens WHERE token_hash')));
  assert.equal(await registrationRepo.deleteUnverifiedUser('u-pending'), 1);
  console.log('Account transaction tests passed (atomic registration, verified-session SQL boundary, commit, rollback, password reset, session revocation and email verification).');
})().catch(error => { console.error(error); process.exit(1); });
