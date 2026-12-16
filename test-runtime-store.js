'use strict';
const assert = require('node:assert/strict');
const { createRuntimeStore } = require('../db/runtime-store');
class FakePool {
  constructor(){ this.state=null; this.revision=0; this.relational={users:new Map(),businesses:new Map(),listings:new Map(),user_sessions:new Map(),business_profiles:new Map(),business_branches:new Map()}; this.client={query:(sql,args)=>this.query(sql,args),release:()=>{}}; }
  async connect(){ return this.client; }
  async query(sql,args=[]){
    if(sql.includes('pg_try_advisory_lock'))return {rowCount:1,rows:[{locked:true}]};
    if(sql.includes('SELECT state FROM karibu_app_state'))return {rowCount:this.state?1:0,rows:this.state?[{state:this.state}]:[]};
    if(sql.includes('INSERT INTO karibu_app_state')){this.state=JSON.parse(args[0]);this.revision=1;return {rowCount:1,rows:[]};}
    if(sql.includes('UPDATE karibu_app_state')){this.state=JSON.parse(args[0]);this.revision++;return {rowCount:1,rows:[]};}
    if(sql.includes('SELECT revision, updated_at'))return {rowCount:this.state?1:0,rows:this.state?[{revision:String(this.revision),updated_at:'2026-12-09T00:00:00Z'}]:[]};
    const match=sql.match(/INSERT INTO (users|businesses|listings|user_sessions|business_profiles|business_branches)\(/);
    if(match){const table=match[1]==='user_sessions'?'user_sessions':match[1],id=args[0];this.relational[table].set(id,args);return {rowCount:1,rows:[]};}
    const del=sql.match(/DELETE FROM (users|businesses|listings|user_sessions|business_profiles|business_branches)/);
    if(del){const table=del[1],keep=new Set(args[0]);for(const id of this.relational[table].keys())if(!keep.has(id))this.relational[table].delete(id);return {rowCount:1,rows:[]};}
    return {rowCount:1,rows:[]};
  }
  async end(){}
}
(async()=>{
  const pool=new FakePool();
  const store=createRuntimeStore({connectionString:'postgres://test',PoolClass:class extends FakePool {constructor(){return pool;}}});
  const user={id:'u1',name:'Test User',email:'test@example.com',role:'customer',salt:'salt',passwordHash:'hash',emailVerified:true,accountStatus:'active'};
  const initial={users:[user],businesses:[{id:'b1',ownerId:'u1',name:'Test shop',category:'Retail',area:'Umoja'}],branches:[{id:'br1',businessId:'b1',name:'Branch 1'}],listings:[{id:'l1',businessId:'b1',title:'Item'}],sessions:[{userId:'u1',tokenHash:'abc',expiresAt:Date.now()+60000}]};
  const loaded=await store.initialize('/path/that/does/not/exist',initial);
  assert.deepEqual(loaded,initial);
  assert.equal(pool.relational.users.size,1);assert.equal(pool.relational.businesses.size,1);assert.equal(pool.relational.business_profiles.size,1);assert.equal(pool.relational.business_branches.size,1);assert.equal(pool.relational.listings.size,1);assert.equal(pool.relational.user_sessions.size,1);
  const updated={users:[user],businesses:[{id:'b1',ownerId:'u1',name:'Updated shop'}],branches:[],listings:[],sessions:[]};
  await store.saveSnapshot(JSON.stringify(updated));
  const health=await store.health();
  assert.equal(health.ready,true);assert.equal(health.revision,'2');assert.equal(pool.state.listings.length,0);assert.equal(pool.relational.listings.size,0);assert.equal(pool.relational.user_sessions.size,0);assert.equal(pool.relational.business_branches.size,0);
  await store.close();
  console.log('PostgreSQL runtime-store + relational synchronization tests passed (mocked database; no live PostgreSQL connection).');
})().catch(error=>{console.error(error);process.exit(1);});
