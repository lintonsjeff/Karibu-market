'use strict';
// One-time, offline administrator bootstrap. Run with the application stopped.
const crypto = require('node:crypto');
async function main() {
  const connectionString = process.env.DATABASE_URL;
  const email = String(process.env.KARIBU_BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  if (!connectionString || !email) throw new Error('Set DATABASE_URL and KARIBU_BOOTSTRAP_ADMIN_EMAIL.');
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString, max: 1, connectionTimeoutMillis: 10000 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock($1)', [731928411]);
    const admins = await client.query("SELECT COUNT(*)::int AS count FROM users WHERE role='admin' AND account_status='active'");
    if (Number(admins.rows?.[0]?.count || 0) > 0) throw new Error('Bootstrap refused: an active administrator already exists. Use the authenticated administrator role-management endpoint instead.');
    const found = await client.query('SELECT id,role,email_verified,account_status FROM users WHERE email_normalized=$1 FOR UPDATE', [email]);
    const user = found.rows?.[0];
    if (!user) throw new Error('Bootstrap account not found. Register the account first.');
    if (!user.email_verified || user.account_status !== 'active') throw new Error('Bootstrap requires an active, email-verified account.');
    await client.query("UPDATE users SET role='admin',updated_at=NOW(),legacy_payload=COALESCE(legacy_payload,'{}'::jsonb) || jsonb_build_object('role','admin') WHERE id=$1", [user.id]);
    await client.query('INSERT INTO account_audit_events(id,actor_id,action,target_user_id,details,created_at) VALUES($1,NULL,$2,$3,$4::jsonb,NOW())', [`admin_bootstrap_${crypto.randomUUID()}`,'administrator_bootstrap',user.id,JSON.stringify({ email })]);
    await client.query('COMMIT');
    process.stdout.write(`Administrator access granted to ${email}.\n`);
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch (_) {}
    throw error;
  } finally { client.release(); await pool.end(); }
}
main().catch(error => { process.stderr.write(`${error.message}\n`); process.exitCode = 1; });
