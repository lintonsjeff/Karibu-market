'use strict';
// Single-writer PostgreSQL runtime store. The current app data model is a JSON document;
// this adapter persists that document transactionally while the normalized repository
// refactor is completed in a later release.
const fs = require('node:fs');
const path = require('node:path');
const { syncCoreRelational } = require('./relational-sync');

const LOCK_ID = 731928410;

function createRuntimeStore({ connectionString, ssl, PoolClass } = {}) {
  const Pool = PoolClass || require('pg').Pool;
  if (!connectionString) throw new Error('DATABASE_URL is required for PostgreSQL runtime storage.');
  const pool = new Pool({ connectionString, ssl, max: 5, connectionTimeoutMillis: 10000, idleTimeoutMillis: 30000 });
  let lockClient = null;
  let writeQueue = Promise.resolve();
  let ready = false;

  async function initialize(jsonPath, seedState) {
    lockClient = await pool.connect();
    const lockResult = await lockClient.query('SELECT pg_try_advisory_lock($1) AS locked', [LOCK_ID]);
    if (!lockResult.rows?.[0]?.locked) throw new Error('Another Karibu application instance already holds the database lock. v3.24 supports one app instance per database.');
    // Apply idempotent relational schema before synchronizing live application state.
    const schemaPath = path.join(__dirname, 'schema.sql');
    await lockClient.query(fs.readFileSync(schemaPath, 'utf8'));
    await lockClient.query(`CREATE TABLE IF NOT EXISTS karibu_app_state (
      id SMALLINT PRIMARY KEY CHECK (id = 1),
      state JSONB NOT NULL,
      revision BIGINT NOT NULL DEFAULT 1,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`);
    const existing = await lockClient.query('SELECT state FROM karibu_app_state WHERE id = 1');
    if (existing.rowCount) {
      await lockClient.query('BEGIN');
      try { await syncCoreRelational(lockClient, existing.rows[0].state); await lockClient.query('COMMIT'); }
      catch (error) { await lockClient.query('ROLLBACK'); throw error; }
      ready = true;
      return existing.rows[0].state;
    }
    let initial;
    if (fs.existsSync(jsonPath)) {
      initial = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    } else {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('PostgreSQL has no Karibu state row and the JSON source file is missing. Restore/import verified data before starting.');
      }
      initial = seedState;
    }
    await lockClient.query('BEGIN');
    try {
      await lockClient.query('INSERT INTO karibu_app_state(id,state,revision) VALUES (1,$1::jsonb,1)', [JSON.stringify(initial)]);
      await syncCoreRelational(lockClient, initial);
      await lockClient.query('COMMIT');
    } catch (error) {
      await lockClient.query('ROLLBACK');
      throw error;
    }
    ready = true;
    return initial;
  }

  function saveSnapshot(snapshot) {
    if (!ready) return Promise.reject(new Error('PostgreSQL runtime store is not ready.'));
    writeQueue = writeQueue.catch(() => {}).then(async () => {
      await lockClient.query('BEGIN');
      try {
        const state = typeof snapshot === 'string' ? JSON.parse(snapshot) : snapshot;
        await lockClient.query('UPDATE karibu_app_state SET state=$1::jsonb, revision=revision+1, updated_at=NOW() WHERE id=1', [JSON.stringify(state)]);
        await syncCoreRelational(lockClient, state);
        await lockClient.query('COMMIT');
      } catch (error) {
        await lockClient.query('ROLLBACK');
        throw error;
      }
    });
    return writeQueue;
  }

  async function health() {
    if (!ready) return { ready: false };
    const result = await lockClient.query('SELECT revision, updated_at FROM karibu_app_state WHERE id=1');
    return { ready: result.rowCount === 1, revision: result.rows[0]?.revision ?? null, updatedAt: result.rows[0]?.updated_at ?? null };
  }

  async function close() {
    if (lockClient) {
      try { await lockClient.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]); } finally { lockClient.release(); lockClient = null; }
    }
    await pool.end();
  }

  // Explicit transaction bridge for account repository operations.
  async function transaction(work) {
    if (!ready) throw new Error('PostgreSQL runtime store is not ready.');
    const connection = await pool.connect();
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

  // Read-only query bridge for staged relational API cutover. Writes remain
  // owned by the runtime store/repositories and are never exposed here.
  function query(sql, params = []) {
    if (!ready) return Promise.reject(new Error('PostgreSQL runtime store is not ready.'));
    return pool.query(sql, params);
  }

  return { initialize, saveSnapshot, health, query, transaction, close };
}

module.exports = { createRuntimeStore };
