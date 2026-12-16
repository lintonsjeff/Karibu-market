'use strict';

async function hydrateRequestAuth(req, authenticator) {
  if (!req || typeof req !== 'object') throw new TypeError('A request object is required.');
  if (!authenticator || typeof authenticator.authenticate !== 'function') {
    throw new TypeError('A request authenticator with authenticate() is required.');
  }
  // Mark resolution only after the authoritative lookup succeeds. Database errors
  // must propagate; callers must never fall back to a stale JSON session.
  const user = await authenticator.authenticate(req);
  req.authenticatedUser = user || null;
  req.authenticatedUserResolved = true;
  return req.authenticatedUser;
}

function getRequestUser(req, { postgresEnabled = false, legacyResolver } = {}) {
  if (postgresEnabled) {
    return req?.authenticatedUserResolved === true ? (req.authenticatedUser || null) : null;
  }
  if (typeof legacyResolver !== 'function') throw new TypeError('A legacy user resolver is required when PostgreSQL is disabled.');
  return legacyResolver(req);
}

module.exports = { hydrateRequestAuth, getRequestUser };
