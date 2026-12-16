'use strict';
// Loss-preserving mapping from the live JSONB document to core relational tables.
function arr(state, key) { const value = state && state[key]; if (value == null) return []; if (!Array.isArray(value)) throw new Error(`Collection ${key} must be an array.`); return value; }
function text(value) { return value == null ? '' : String(value); }
function roleOf(value) { return ['customer','seller','admin'].includes(value) ? value : 'customer'; }
function project(state) {
  const users = arr(state,'users').map((u,i) => {
    if (!u || !u.id || !u.email || !u.passwordHash || !u.salt) throw new Error(`User at index ${i} is missing id, email, salt or passwordHash; refusing partial projection.`);
    const email = text(u.email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error(`User ${u.id} has an invalid email.`);
    return {id:text(u.id),name:text(u.name)||'Karibu member',email,email_normalized:email,role:roleOf(u.role),password_hash:text(u.passwordHash),salt:text(u.salt),created_at:u.createdAt||null,updated_at:u.updatedAt||null,email_verified:u.emailVerified!==false,email_verified_at:u.emailVerifiedAt||null,account_status:u.accountStatus==='suspended'?'suspended':'active',suspended_at:u.suspendedAt||null,legacy_payload:u};
  });
  const userIds = new Set(users.map(u=>u.id));
  const businesses = arr(state,'businesses').map(b=>({id:text(b.id),owner_id:userIds.has(text(b.ownerId||b.userId))?text(b.ownerId||b.userId):null,name:text(b.name||b.title)||'Unnamed business',country_code:text(b.countryCode||'KE').toUpperCase().slice(0,2),currency_code:text(b.currencyCode||'KES').toUpperCase().slice(0,3),legacy_payload:b})).filter(b=>b.id);
  const businessIds = new Set(businesses.map(b=>b.id));
  const businessProfiles = arr(state,'businesses').map(b=>({
    business_id:text(b.id), owner_id:userIds.has(text(b.ownerId||b.userId))?text(b.ownerId||b.userId):null,
    category:text(b.category)||null, description:text(b.description)||null,
    phone:text(b.phone)||null, whatsapp:text(b.whatsapp)||null, area:text(b.area)||null,
    latitude:b.lat!=null&&b.lat!==''&&Number.isFinite(Number(b.lat))?Number(b.lat):null,
    longitude:b.lng!=null&&b.lng!==''&&Number.isFinite(Number(b.lng))?Number(b.lng):null,
    is_open:b.isOpen===true, hours:text(b.hours)||null, verified:b.verified===true,
    followers:Number.isInteger(Number(b.followers))&&Number(b.followers)>=0?Number(b.followers):0,
    legacy_payload:b
  })).filter(b=>businessIds.has(b.business_id));
  const branches = arr(state,'branches').map((b,i)=>({
    id:text(b.id||b.branchId), business_id:text(b.businessId), name:text(b.name||b.title)||`Branch ${i+1}`,
    area:text(b.area)||null, address:text(b.address)||null,
    latitude:b.lat!=null&&b.lat!==''&&Number.isFinite(Number(b.lat))?Number(b.lat):null,
    longitude:b.lng!=null&&b.lng!==''&&Number.isFinite(Number(b.lng))?Number(b.lng):null,
    is_open:b.isOpen===true, hours:text(b.hours)||null, legacy_payload:b
  })).filter(b=>b.id&&businessIds.has(b.business_id));
  const listings = arr(state,'listings').map(l=>({id:text(l.id),business_id:businessIds.has(text(l.businessId))?text(l.businessId):null,title:text(l.title||l.name)||'Untitled listing',country_code:text(l.countryCode||'KE').toUpperCase().slice(0,2),currency_code:text(l.currencyCode||'KES').toUpperCase().slice(0,3),legacy_payload:l})).filter(l=>l.id);
  const sessions = arr(state,'sessions').map((s,i)=>{
    if(!s||!s.userId||!s.tokenHash||!userIds.has(text(s.userId))) return null;
    const expiry=Number(s.expiresAt); if(!Number.isFinite(expiry)||expiry<=0)return null;
    return {id:`session_${text(s.userId)}_${i}_${text(s.tokenHash).slice(0,12)}`,user_id:text(s.userId),token_hash:text(s.tokenHash),expires_at:new Date(expiry),legacy_payload:s};
  }).filter(Boolean);
  return {users,businesses,businessProfiles,branches,listings,sessions};
}
module.exports={project};
