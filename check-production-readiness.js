'use strict';

function inspectProductionEnvironment(env = process.env) {
  const checks = [];
  const add = (name, status, detail) => checks.push({ name, status, detail });
  const isProduction = env.NODE_ENV === 'production';
  add('NODE_ENV', isProduction ? 'pass' : 'fail', isProduction ? 'Production mode is enabled.' : 'Set NODE_ENV=production before deployment.');

  const publicUrl = parseUrl(env.KARIBU_PUBLIC_URL);
  add('KARIBU_PUBLIC_URL', publicUrl?.protocol === 'https:' ? 'pass' : 'fail', publicUrl?.protocol === 'https:' ? 'Public application URL uses HTTPS.' : 'Set KARIBU_PUBLIC_URL to the final public HTTPS URL.');

  const emailUrl = parseUrl(env.KARIBU_EMAIL_WEBHOOK_URL);
  add('KARIBU_EMAIL_WEBHOOK_URL', emailUrl?.protocol === 'https:' ? 'pass' : 'fail', emailUrl?.protocol === 'https:' ? 'Email webhook URL uses HTTPS.' : 'Set KARIBU_EMAIL_WEBHOOK_URL to an HTTPS endpoint that accepts Karibu email payloads.');

  const secret = String(env.KARIBU_EMAIL_WEBHOOK_SECRET || '');
  add('KARIBU_EMAIL_WEBHOOK_SECRET', secret.length >= 32 && !isPlaceholder(secret) ? 'pass' : 'fail', secret.length >= 32 && !isPlaceholder(secret) ? 'Webhook signing secret is present and sufficiently long.' : 'Set a unique random webhook signing secret of at least 32 characters.');

  const databaseUrl = parseUrl(env.DATABASE_URL);
  const validDatabase = databaseUrl && ['postgres:', 'postgresql:'].includes(databaseUrl.protocol) && databaseUrl.hostname && databaseUrl.pathname.length > 1;
  add('DATABASE_URL', validDatabase ? 'pass' : 'fail', validDatabase ? 'PostgreSQL connection URL is configured (credentials are not displayed).' : 'Set DATABASE_URL to the managed PostgreSQL database.');

  const ssl = String(env.PGSSL || '').toLowerCase() === 'true';
  add('PGSSL', ssl ? 'pass' : 'fail', ssl ? 'PostgreSQL TLS is enabled.' : 'Set PGSSL=true for production database connections.');
  const rejectUnauthorized = String(env.PGSSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false';
  add('PGSSL_REJECT_UNAUTHORIZED', rejectUnauthorized ? 'pass' : 'fail', rejectUnauthorized ? 'PostgreSQL certificate validation remains enabled.' : 'Do not disable PostgreSQL certificate validation in production.');

  const bootstrapSecret = String(env.KARIBU_ADMIN_BOOTSTRAP_SECRET || '');
  add('KARIBU_ADMIN_BOOTSTRAP_SECRET', !bootstrapSecret ? 'pass' : 'warn', !bootstrapSecret ? 'One-time administrator bootstrap secret is absent.' : 'Remove this secret after the first administrator account has been created.');

  add('KARIBU_ALLOW_DEMO_SEED', String(env.KARIBU_ALLOW_DEMO_SEED || '').toLowerCase() !== 'true' ? 'pass' : 'fail', String(env.KARIBU_ALLOW_DEMO_SEED || '').toLowerCase() !== 'true' ? 'Demo seed override is disabled.' : 'Remove KARIBU_ALLOW_DEMO_SEED=true; never start a public production service with demo seeding enabled.');

  const port = env.PORT === undefined || env.PORT === '' ? 8080 : Number(env.PORT);
  add('PORT', Number.isInteger(port) && port > 0 && port <= 65535 ? 'pass' : 'fail', Number.isInteger(port) && port > 0 && port <= 65535 ? `Valid listening port configured (${port}).` : 'PORT must be an integer between 1 and 65535.');

  const emailFrom = String(env.KARIBU_EMAIL_FROM || '');
  add('KARIBU_EMAIL_FROM', emailFrom.includes('@') && !isPlaceholder(emailFrom) ? 'pass' : 'warn', emailFrom.includes('@') && !isPlaceholder(emailFrom) ? 'Sender identity is configured.' : 'Set KARIBU_EMAIL_FROM to a real sender name and verified email address.');

  const failures = checks.filter(check => check.status === 'fail').length;
  const warnings = checks.filter(check => check.status === 'warn').length;
  return { ready: failures === 0, summary: { passed: checks.filter(x => x.status === 'pass').length, warnings, failed: failures }, checks,
    limitations: ['This checks environment configuration only; it does not connect to PostgreSQL or verify email delivery.', 'Run npm run check:postgres-readiness against the actual production database before deployment.', 'The current PostgreSQL runtime uses a single-instance advisory lock and is not horizontally scalable.', 'A passing report does not replace security review, backups, restore testing, privacy/legal review or end-to-end testing.'] };
}

function parseUrl(value) {
  try { return value ? new URL(value) : null; } catch { return null; }
}
function isPlaceholder(value) {
  return /your-domain|example\.com|replace-with|your-email-webhook|placeholder/i.test(value);
}

if (require.main === module) {
  const report = inspectProductionEnvironment();
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  if (!report.ready) process.exitCode = 1;
}

module.exports = { inspectProductionEnvironment };
