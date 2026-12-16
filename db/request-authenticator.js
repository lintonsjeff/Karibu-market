'use strict';
const crypto = require('node:crypto');

function readCookie(header, name) {
  for (const part of String(header || '').split(';')) {
    const index = part.indexOf('=');
    if (index < 0) continue;
    if (part.slice(0, index).trim() !== name) continue;
    const value = part.slice(index + 1).trim();
    try { return decodeURIComponent(value); } catch (_) { return value; }
  }
  return '';
}

function requestToken(req, cookieName = 'karibu_session') {
  const authorization = String(req?.headers?.authorization || '').trim();
  const bearer = authorization.match(/^Bearer\s+(.+)$/i);
  if (bearer && bearer[1].trim()) return bearer[1].trim();
  return readCookie(req?.headers?.cookie, cookieName);
}

function createRequestAuthenticator(accountAuthAdapter, { cookieName = 'karibu_session' } = {}) {
  if (!accountAuthAdapter || typeof accountAuthAdapter.resolveUser !== 'function') {
    throw new TypeError('An account authentication adapter with resolveUser() is required.');
  }
  if (typeof cookieName !== 'string' || !cookieName.trim()) throw new TypeError('A cookie name is required.');
  return {
    async authenticate(req, now = new Date()) {
      const token = requestToken(req, cookieName);
      if (!token) return null;
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
      return accountAuthAdapter.resolveUser(tokenHash, now);
    }
  };
}

module.exports = { createRequestAuthenticator, requestToken, readCookie };
