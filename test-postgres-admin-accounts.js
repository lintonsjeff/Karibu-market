'use strict';
const assert = require('node:assert/strict');
const { createAccountRepository } = require('../db/account-repository');
function makePool({ adminCount = 2, missing = false } = {}) {
  const log = [];
  const pool = {
    async query(sql, values = []) {
      log.push({ sql, values });
      if (sql.startsWith('SELECT id,name,email,role,email_verified')) return { rows: [{ id: 'u1', name: 'Test User', email: 'u1@example.test', role: 'customer', email_verified: true, account_status: 'active' }] };
      if (sql.startsWith('SELECT id,actor_id,action')) return { rows: [{ id: 'a1', actor_id: 'admin1', action: 'account_suspended', target_user_id: 'u1', details: { reason: 'abuse' } }] };
      throw new Error(`Unexpected pool query: ${sql}`);
    },
    async connect() { return {
      async query(sql, values = []) {
        log.push({ sql, values });
        if (['BEGIN','COMMIT','ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 };
        if (sql.startsWith('SELECT id,role,account_status')) return { rows: missing ? [] : [{ id: values[0], role: 'customer', account_status: 'active' }], rowCount: missing ? 0 : 1 };
        if (sql.startsWith('UPDATE users SET account_status')) return { rows: [{ id: values[0], account_status: values[1], suspended_at: values[2] }], rowCount: 1 };
        if (sql.startsWith('DELETE FROM user_sessions')) return { rows: [], rowCount: 2 };
        if (sql.startsWith('INSERT INTO account_audit_events')) return { rows: [], rowCount: 1 };
        if (sql.startsWith('SELECT COUNT(*)::int')) return { rows: [{ count: adminCount }] };
        throw new Error(`Unexpected transaction query: ${sql}`);
      }, release() { log.push({ sql: 'RELEASE' }); }
    }; }
  };
  return { pool, log };
}
(async () => {
  const { pool, log } = makePool();
  const repo = createAccountRepository(pool);
  const users = await repo.listAdminUsers({ query: 'u1', status: 'active' });
  assert.equal(users[0].id, 'u1');
  assert(log.some(x => x.sql.includes('LOWER(name) LIKE')));
  const events = await repo.listAccountAudit();
  assert.equal(events[0].action, 'account_suspended');
  const updated = await repo.updateAccountStatus('u1', 'suspended', new Date(), { id: 'a2', actorId: 'admin1', action: 'account_suspended', details: { reason: 'abuse' } });
  assert.equal(updated.account_status, 'suspended');
  assert(log.some(x => x.sql.startsWith('DELETE FROM user_sessions')));
  assert(log.some(x => x.sql.startsWith('INSERT INTO account_audit_events')));
  assert.equal(log.filter(x => x.sql === 'COMMIT').length, 1);

  const missing = makePool({ missing: true });
  assert.equal(await createAccountRepository(missing.pool).updateAccountStatus('missing', 'active'), null);

  const lastAdmin = makePool({ adminCount: 1 });
  const adminRepo = createAccountRepository(lastAdmin.pool);
  // Change mock target to administrator for the invariant check.
  const originalConnect = lastAdmin.pool.connect;
  lastAdmin.pool.connect = async () => { const c = await originalConnect(); const q = c.query; c.query = async (sql, values) => sql.startsWith('SELECT id,role,account_status') ? { rows: [{ id: 'admin1', role: 'admin', account_status: 'active' }], rowCount: 1 } : q(sql, values); return c; };
  await assert.rejects(adminRepo.updateAccountStatus('admin1', 'suspended'), e => e.code === 'LAST_ACTIVE_ADMIN');
  assert(lastAdmin.log.some(x => x.sql === 'ROLLBACK'));
  // Role transitions are serialized and audited; last active admin cannot be demoted.
  const roleLog=[];
  const rolePool={async query(){throw new Error('Unexpected direct query');},async connect(){return {async query(sql,values=[]){roleLog.push({sql,values});if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[],rowCount:0};if(sql.startsWith('SELECT pg_advisory_xact_lock'))return {rows:[],rowCount:1};if(sql.startsWith('SELECT id,role,email_verified'))return {rows:[{id:values[0],role:'customer',email_verified:true,account_status:'active'}],rowCount:1};if(sql.startsWith('UPDATE users SET role'))return {rows:[{id:values[0],role:values[1]}],rowCount:1};if(sql.startsWith('INSERT INTO account_audit_events'))return {rows:[],rowCount:1};throw new Error(`Unexpected role query: ${sql}`);},release(){}};}};
  const roleResult=await createAccountRepository(rolePool).updateUserRole('u2','admin',{id:'role-audit',actorId:'admin1',action:'account_role_changed',details:{to:'admin'}});
  assert.equal(roleResult.role,'admin');
  assert(roleLog.some(x=>x.sql.startsWith('SELECT pg_advisory_xact_lock')));
  assert(roleLog.some(x=>x.sql.startsWith('INSERT INTO account_audit_events')));
  const unsafePool={...rolePool,connect:async()=>({async query(sql,values=[]){if(['BEGIN','COMMIT','ROLLBACK'].includes(sql))return {rows:[],rowCount:0};if(sql.startsWith('SELECT pg_advisory_xact_lock'))return {rows:[],rowCount:1};if(sql.startsWith('SELECT id,role,email_verified'))return {rows:[{id:'admin1',role:'admin',email_verified:true,account_status:'active'}],rowCount:1};if(sql.startsWith('SELECT COUNT(*)::int'))return {rows:[{count:1}],rowCount:1};throw new Error(`Unexpected demotion query: ${sql}`);},release(){}})};
  await assert.rejects(createAccountRepository(unsafePool).updateUserRole('admin1','seller'),e=>e.code==='LAST_ACTIVE_ADMIN');
  console.log('PostgreSQL administrator account tests passed (mocked transaction boundary; no live database connection).');
})().catch(error => { console.error(error); process.exit(1); });
