'use strict';

const { Pool } = require('pg');
const { inspectPostgresReadiness } = require('../db/postgres-readiness');

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL is required. No database connection was attempted.');
    process.exitCode = 2;
    return;
  }
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10000 });
  try {
    const report = await inspectPostgresReadiness(pool);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    if (!report.ready) process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main().catch(error => {
  console.error(`PostgreSQL readiness check failed: ${error.message}`);
  process.exitCode = 1;
});
