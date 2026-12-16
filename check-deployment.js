'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { inspectProductionEnvironment } = require('./check-production-readiness');
const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8');
const worker = fs.readFileSync(path.join(root, 'public', 'sw.js'), 'utf8');
const docker = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
const operational = [
  { name: 'Node.js runtime requirement', status: Number(pkg.engines?.node?.match(/\d+/)?.[0] || 0) >= 20 ? 'pass' : 'fail', detail: `Package requires Node.js ${pkg.engines?.node || 'unspecified'}.` },
  { name: 'Release version consistency', status: server.includes("require('./package.json').version") && !/version:'\d+\.\d+\.\d+'/.test(server) ? 'pass' : 'fail', detail: 'Health endpoints derive the release version from package.json.' },
  { name: 'PWA cache release version', status: worker.includes(`karibu-kenya-v${pkg.version.split('.').slice(0, 2).join('.')}-shell`) ? 'pass' : 'fail', detail: `Service-worker cache should identify release ${pkg.version}.` },
  { name: 'Deployment health endpoints', status: server.includes("p==='/api/health'") && server.includes("p==='/api/ready'") ? 'pass' : 'fail', detail: 'Liveness and readiness endpoints are present.' },
  { name: 'Container health check', status: docker.includes('HEALTHCHECK') && docker.includes('/api/ready') ? 'pass' : 'fail', detail: 'Docker health check uses the readiness endpoint.' },
  { name: 'Single-instance constraint', status: 'warn', detail: 'Run one application instance only while PostgreSQL advisory-lock architecture remains in place.' }
];
const env = inspectProductionEnvironment();
const checks = [...env.checks, ...operational];
const summary = { passed: checks.filter(x => x.status === 'pass').length, warnings: checks.filter(x => x.status === 'warn').length, failed: checks.filter(x => x.status === 'fail').length };
const combined = { version: pkg.version, ready: summary.failed === 0, summary, checks, limitations: [...env.limitations, 'This preflight does not deploy the application or connect to the live database or email provider.'] };
process.stdout.write(`${JSON.stringify(combined, null, 2)}\n`);
if (!combined.ready) process.exitCode = 1;
