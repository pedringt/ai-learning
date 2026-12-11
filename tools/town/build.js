#!/usr/bin/env node
// Joins the town's source files (town-src/*.js, in name order) into the one script town.html loads:
// assets/town/town.js. The pieces share one function scope, exactly as when the script was a single block in town.html,
// so a name declared in any file is visible in all of them.
//   node tools/town/build.js           write assets/town/town.js
//   node tools/town/build.js --check   exit 1 if assets/town/town.js is out of date (used by the tests)
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.join(__dirname, '..', '..');
const SRC = path.join(ROOT, 'town-src');
const OUT = path.join(ROOT, 'assets', 'town', 'town.js');

function fingerprint(text) { return crypto.createHash('sha256').update(text).digest('hex').slice(0, 12); }

function build() {
  const files = fs.readdirSync(SRC).filter((n) => n.endsWith('.js')).sort();
  const body = files.map((n) => fs.readFileSync(path.join(SRC, n), 'utf8').replace(/\n+$/, '')).join('\n');
  // TOWN_BUILD is a fingerprint of the sources. The shader warm-up (#770) stores it so a returning visitor skips the warm-up
  // until the script changes. (The browser's reported file size cannot do this job: it reads 0 when the file comes from cache.)
  const stamp = fingerprint(body);
  return `// BUILT FILE: do not edit. Edit town-src/*.js and run \`make town-build\`. Sources, in order: ${files.join(', ')}\n(function(){\n'use strict';\nvar TOWN_BUILD='${stamp}';\n${body}\n})();\n`;
}

module.exports = { build, fingerprint, OUT };

if (require.main === module) {
  const text = build();
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (now !== text) { console.error('assets/town/town.js is out of date: run `make town-build`'); process.exit(1); }
    console.log('assets/town/town.js is up to date');
  } else {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, text);
    console.log(`wrote ${path.relative(ROOT, OUT)} (${(text.length / 1024).toFixed(0)} KB)`);
  }
}
