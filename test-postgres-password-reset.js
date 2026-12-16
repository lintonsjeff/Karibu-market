'use strict';
const assert = require('node:assert/strict');
const { createAccountRepository } = require('../db/account-repository');
function mockPool({ missingUser = false, failUpdate = false } = {}) {
  const log = [];
  const pool = {
    async query(sql, values = []) { log.push({ sql, values }); if (sql.startsWith('DELETE FROM password_reset_tokens WHERE token_hash')) return { rows: [], rowCount: 1 }; throw new Error(`Unexpected pool query: ${sql}`); },
    async connect() { return {
      async query(sql, values = []) {
        log.push({ sql, values });
        if (['BEGIN','COMMIT','ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 };
        if (sql.startsWith('SELECT id FROM users')) return { rows: missingUser ? [] : [{ id: values[0] }], rowCount: missingUser ? 0 : 1 };
        if (sql.startsWith('DELETE FROM password_reset_tokens WHERE user_id')) return { rows: [], rowCount: 1 };
        if (sql.startsWith('INSERT INTO password_reset_tokens')) return { rows: [{ token_hash: values[0], user_id: values[1] }], rowCount: 1 };
        if (sql.startsWith('DELETE FROM password_reset_tokens WHERE token_hash')) return { rows: [{ user_id: 'u1' }], rowCount: 1 };
        if (sql.startsWith('UPDATE users SET password_hash')) { if (failUpdate) throw new Error('simulated update failure'); return { rows: [{ id: 'u1' }], rowCount: 1 }; }
        if (sql.startsWith('DELETE FROM user_sessions')) return { rows: [], rowCount: 2 };
        throw new Error(`Unexpected transaction query: ${sql}`);
      }, release() { log.push({ sql: 'RELEASE' }); }
    }; }
  };
  return { pool, log };
}
(async () => {
  const { pool, log } = mockPool();
  const repo = createAccountRepository(pool);
  const token = await repo.replacePasswordResetToken('u1', { tokenHash: 'reset-hash', expiresAt: new Date(Date.now() + 3600000) });
  assert.equal(token.token_hash, 'reset-hash');
  assert(log.some(x => x.sql.startsWith('DELETE FROM password_reset_tokens WHERE user_id')));
  assert.equal(log.filter(x => x.sql === 'BEGIN').length, 1);
  assert.equal(log.filter(x => x.sql === 'COMMIT').length, 1);

  const missing = mockPool({ missingUser: true });
  assert.equal(await createAccountRepository(missing.pool).replacePasswordResetToken('missing', { tokenHash: 'h', expiresAt: new Date() }), null);
  assert(missing.log.some(x => x.sql === 'ROLLBACK') === false);
  assert(!missing.log.some(x => x.sql.startsWith('INSERT INTO password_reset_tokens')));

  const completed = mockPool();
  const result = await createAccountRepository(completed.pool).completePasswordReset({ tokenHash: 'reset-hash', passwordHash: 'new-password-hash', salt: 'new-salt' });
  assert.deepEqual(result, { userId: 'u1' });
  assert(completed.log.some(x => x.sql.includes("'{passwordChangedAt}'")));
  assert(completed.log.some(x => x.sql.startsWith('DELETE FROM user_sessions')));
  assert.equal(completed.log.filter(x => x.sql === 'COMMIT').length, 1);

  const failed = mockPool({ failUpdate: true });
  await assert.rejects(createAccountRepository(failed.pool).completePasswordReset({ tokenHash: 'reset-hash', passwordHash: 'bad', salt: 'salt' }), /simulated update failure/);
  assert(failed.log.some(x => x.sql === 'ROLLBACK'));
  assert(!failed.log.some(x => x.sql === 'COMMIT'));
  await repo.deleteOneTimeToken('password_reset', 'reset-hash');
  assert(log.some(x => x.sql.startsWith('DELETE FROM password_reset_tokens WHERE token_hash')));
  console.log('PostgreSQL password reset tests passed (mocked transaction boundary; no live database connection).');
})().catch(error => { console.error(error); process.exit(1); });
