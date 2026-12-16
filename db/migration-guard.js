'use strict';

function validateMigrationIntent({ argv = [], env = process.env } = {}) {
  const errors = [];
  if (!argv.includes('--confirm-staging-import')) {
    errors.push('Explicit confirmation is required: pass --confirm-staging-import.');
  }
  if (env.KARIBU_MIGRATION_TARGET !== 'staging') {
    errors.push('KARIBU_MIGRATION_TARGET must be set to staging.');
  }
  if (env.NODE_ENV === 'production') {
    errors.push('Refusing JSON import while NODE_ENV=production. Use an isolated staging database.');
  }
  if (!env.DATABASE_URL) errors.push('DATABASE_URL is required.');
  return { ok: errors.length === 0, errors };
}

module.exports = { validateMigrationIntent };
