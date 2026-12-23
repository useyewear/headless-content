'use strict';

/**
 * A fingerprint of the source a Strapi server runs: every file under src/ and config/, plus
 * package.json. The running server answers with it at /api/build-info and the "Deployed" GitHub
 * workflow works it out from the repository, so a match means the push is live.
 *
 *   node src/utils/source-fingerprint.js   prints the fingerprint of this checkout
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const FOLDERS = ['src', 'config'];
const FILES = ['package.json'];

const filesUnder = (root, folder) => {
  const found = [];
  const walk = (relative) => {
    fs.readdirSync(path.join(root, relative), { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : 1))
      .forEach((entry) => {
        const next = `${relative}/${entry.name}`;
        if (entry.isDirectory()) walk(next);
        else if (entry.isFile()) found.push(next);
      });
  };
  if (fs.existsSync(path.join(root, folder))) walk(folder);
  return found;
};

const sourceFingerprint = (root) => {
  const hash = crypto.createHash('sha256');
  [...FOLDERS.flatMap((folder) => filesUnder(root, folder)), ...FILES].forEach((file) => {
    // Line endings differ between a Windows checkout and the server; the source does not.
    const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
    hash.update(`${file}\n${text}\n`);
  });
  return hash.digest('hex').slice(0, 16);
};

module.exports = { sourceFingerprint };

if (require.main === module) {
  process.stdout.write(`${sourceFingerprint(path.resolve(__dirname, '..', '..'))}\n`);
}
