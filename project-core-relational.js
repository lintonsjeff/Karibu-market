'use strict';
// Idempotently projects core entities from karibu_app_state into relational tables.
// JSONB application state remains authoritative until the API repository cutover.
const {Client}=require('pg');
const {project}=require('../db/relational-projection');
async function main(){
 if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL is required.');
 const client=new Client({connectionString:process.env.DATABASE_URL,ssl:process.env.PGSSL==='true'?{rejectUnauthorized:process.env.PGSSL_REJECT_UNAUTHORIZED!=='false'}:undefined});
 await client.connect();
 try{
  await client.query('BEGIN');
  const result=await client.query('SELECT state,revision FROM karibu_app_state WHERE id=1 FOR SHARE');
  if(!result.rowCount)throw new Error('karibu_app_state is empty. Start v3.24 or complete the verified JSON import first.');
  const rows=project(result.rows[0].state);
  for(const u of rows.users)await client.query(`INSERT INTO users(id,name,email,email_normalized,role,password_hash,salt,created_at,updated_at,email_verified,email_verified_at,account_status,suspended_at,legacy_payload) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb) ON CONFLICT(id) DO UPDATE SET name=EXCLUDED.name,email=EXCLUDED.email,email_normalized=EXCLUDED.email_normalized,role=EXCLUDED.role,password_hash=EXCLUDED.password_hash,salt=EXCLUDED.salt,updated_at=EXCLUDED.updated_at,email_verified=EXCLUDED.email_verified,email_verified_at=EXCLUDED.email_verified_at,account_status=EXCLUDED.account_status,suspended_at=EXCLUDED.suspended_at,legacy_payload=EXCLUDED.legacy_payload`,[u.id,u.name,u.email,u.email_normalized,u.role,u.password_hash,u.salt,u.created_at,u.updated_at,u.email_verified,u.email_verified_at,u.account_status,u.suspended_at,JSON.stringify(u.legacy_payload)]);
  for(const b of rows.businesses)await client.query(`INSERT INTO businesses(id,owner_id,name,country_code,currency_code,legacy_payload) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET owner_id=EXCLUDED.owner_id,name=EXCLUDED.name,country_code=EXCLUDED.country_code,currency_code=EXCLUDED.currency_code,legacy_payload=EXCLUDED.legacy_payload`,[b.id,b.owner_id,b.name,b.country_code,b.currency_code,JSON.stringify(b.legacy_payload)]);
  for(const l of rows.listings)await client.query(`INSERT INTO listings(id,business_id,title,country_code,currency_code,legacy_payload) VALUES($1,$2,$3,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET business_id=EXCLUDED.business_id,title=EXCLUDED.title,country_code=EXCLUDED.country_code,currency_code=EXCLUDED.currency_code,legacy_payload=EXCLUDED.legacy_payload`,[l.id,l.business_id,l.title,l.country_code,l.currency_code,JSON.stringify(l.legacy_payload)]);
  for(const s of rows.sessions)await client.query(`INSERT INTO user_sessions(id,user_id,token_hash,expires_at,legacy_payload) VALUES($1,$2,$3,$4,$5::jsonb) ON CONFLICT(id) DO UPDATE SET user_id=EXCLUDED.user_id,token_hash=EXCLUDED.token_hash,expires_at=EXCLUDED.expires_at,legacy_payload=EXCLUDED.legacy_payload`,[s.id,s.user_id,s.token_hash,s.expires_at,JSON.stringify(s.legacy_payload)]);
  await client.query(`INSERT INTO schema_migrations(version) VALUES('00325_core_relational_projection') ON CONFLICT(version) DO NOTHING`);
  await client.query('COMMIT');
  console.log(JSON.stringify({status:'success',sourceRevision:String(result.rows[0].revision),projected:{users:rows.users.length,businesses:rows.businesses.length,listings:rows.listings.length,sessions:rows.sessions.length},note:'Relational projections updated. JSONB application state remains authoritative; live API reads/writes are not yet switched.'},null,2));
 }catch(e){await client.query('ROLLBACK');throw e;}finally{await client.end();}
}
main().catch(e=>{console.error(`Relational projection failed: ${e.message}`);process.exitCode=1;});
