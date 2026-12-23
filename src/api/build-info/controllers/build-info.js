'use strict';

/**
 * build-info controller
 */

const path = require('path');

const { sourceFingerprint, sourceParts } = require('../../../utils/source-fingerprint');

// Worked out once, while the server starts: a request only ever gets this stored value and can
// never make the server read a file. A failure here must not stop the server from starting.
const info = (() => {
  try {
    const root = path.resolve(__dirname, '..', '..', '..', '..');
    return { fingerprint: sourceFingerprint(root), parts: sourceParts(root) };
  } catch {
    return { fingerprint: null, parts: null };
  }
})();

module.exports = {
  find(ctx) {
    ctx.set('Cache-Control', 'no-store');
    ctx.body = info;
  },
};
