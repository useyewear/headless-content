'use strict';

/**
 * build-info controller
 */

const path = require('path');

const { sourceFingerprint } = require('../../../utils/source-fingerprint');

// The source cannot change while the server runs: worked out once, on the first request.
let fingerprint;

module.exports = {
  find(ctx) {
    fingerprint ??= sourceFingerprint(path.resolve(__dirname, '..', '..', '..', '..'));
    ctx.set('Cache-Control', 'no-store');
    ctx.body = { fingerprint };
  },
};
