'use strict';

/**
 * build-info router: one public address that says which source the server runs, read by the
 * "Deployed" GitHub workflow. It holds no content and takes no input.
 */

module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/build-info',
      handler: 'build-info.find',
      config: { auth: false, policies: [], middlewares: [] },
    },
  ],
};
