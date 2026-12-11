// town.html loads one built script, assets/town/town.js, joined from town-src/*.js by tools/town/build.js.
// This fails when a source file was edited without rebuilding, so the served script can never lag the sources.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { build, fingerprint, OUT } = require('../build.js');

test('assets/town/town.js matches town-src (run `make town-build` after editing a source file)', () => {
  assert.ok(fs.existsSync(OUT), 'assets/town/town.js is missing: run `make town-build`');
  assert.strictEqual(fs.readFileSync(OUT, 'utf8'), build(), 'assets/town/town.js is out of date: run `make town-build`');
});

test('town.html loads the built script and holds no large inline script', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'town.html'), 'utf8');
  assert.ok(html.includes('<script src="/assets/town/town.js"></script>'));
  const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1].length);
  assert.ok(inline.every((n) => n < 2000), 'the town script belongs in town-src, not inline in town.html');
});

// #770: the warm-up's "already done" note must not depend on what the browser reports about the file. decodedBodySize reads 0
// when the script comes from cache, which made every second visit warm up again and then stuck the note at a fallback value.
test('the shader warm-up note is the build fingerprint, not a browser-reported size', () => {
  const built = build();
  const stamp = /\nvar TOWN_BUILD='([0-9a-f]{12})';\n/.exec(built);
  assert.ok(stamp, 'the built script declares TOWN_BUILD');
  assert.notStrictEqual(fingerprint('var a=1;'), fingerprint('var a=2;'), 'a changed script gets a new fingerprint');
  assert.strictEqual(fingerprint('var a=1;'), fingerprint('var a=1;'));
  const play = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'town-src', '06-play.js'), 'utf8');
  assert.ok(play.includes('var WARMSIG=TOWN_BUILD;'));
  assert.ok(!/decodedBodySize|encodedBodySize|transferSize/.test(play));
});
