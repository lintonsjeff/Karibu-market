'use strict';
const crypto = require('node:crypto');

function createSessionLogout(repository) {
  if (!repository || typeof repository.revokeSessionByTokenHash !== 'function') {
    throw new TypeError('A session repository with revokeSessionByTokenHash() is required.');
  }
  return {
    async revoke(rawToken) {
      if (typeof rawToken !== 'string' || !rawToken.trim()) return 0;
      const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
      return repository.revokeSessionByTokenHash(tokenHash);
    }
  };
}

module.exports = { createSessionLogout };
