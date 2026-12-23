'use strict';

/**
 * A fingerprint of the source a Strapi server runs: every file under src/. The running server answers with it at /api/build-info and the "Deployed" GitHub
 * workflow works it out from the repository, so a match means the push is live.
 *
 *   node src/utils/source-fingerprint.js   prints the fingerprint of this checkout
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// src/ only: Strapi Cloud rewrites config/ and package.json on its side, so they never match the
// repository (measured 2026-12-23). A push that changes only those two shows as live at once.
const FOLDERS = ['src'];
const FILES = [];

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

/**
 * One short fingerprint per part (each entry directly under src/, config/ as a whole, package.json),
 * so a mismatch between a checkout and the running server names the part that differs.
 */
const sourceParts = (root) => {
  const parts = {};
  [...FOLDERS.flatMap((folder) => filesUnder(root, folder)), ...FILES].forEach((file) => {
    const [top, second] = file.split('/');
    const part = top === 'src' ? `src/${second}` : top;
    const text = fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
    (parts[part] ||= crypto.createHash('sha256')).update(`${file}\n${text}\n`);
  });
  return Object.fromEntries(
    Object.entries(parts).map(([part, hash]) => [part, hash.digest('hex').slice(0, 8)])
  );
};

module.exports = { sourceFingerprint, sourceParts };

if (require.main === module) {
  const root = path.resolve(__dirname, '..', '..');
  process.stdout.write(
    process.argv.includes('--parts')
      ? `${JSON.stringify(sourceParts(root))}\n`
      : `${sourceFingerprint(root)}\n`
  );
}
