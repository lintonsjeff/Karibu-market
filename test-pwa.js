'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const base = path.join(__dirname, '..', 'public');
const manifest = JSON.parse(fs.readFileSync(path.join(base, 'manifest.webmanifest'), 'utf8'));
const worker = fs.readFileSync(path.join(base, 'sw.js'), 'utf8');
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
assert.equal(manifest.name, 'Karibu Kenya');
assert.equal(manifest.short_name, 'Karibu');
assert.equal(manifest.display, 'standalone');
assert.equal(manifest.start_url, '/');
for (const icon of manifest.icons) {
  assert(fs.existsSync(path.join(base, icon.src.replace(/^\//, ''))), `manifest icon exists: ${icon.src}`);
}
assert(worker.includes("'karibu-kenya-v3.57-shell'"), 'service worker cache is versioned');
assert(worker.includes("'/offline.html'"), 'offline fallback is cached and used');
assert(worker.includes("url.pathname.startsWith('/api/')"), 'API responses are excluded from service-worker caching');
assert(worker.includes("key.startsWith('karibu-kenya-')"), 'old Karibu caches are cleaned up');
assert(fs.existsSync(path.join(base, 'offline.html')), 'offline fallback page exists');
assert(html.includes('apple-mobile-web-app-capable'), 'iOS home-screen metadata exists');
assert(html.includes("navigator.serviceWorker.register('/sw.js')"), 'service worker registration exists');
console.log('PWA checks passed.');
