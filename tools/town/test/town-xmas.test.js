// The town's Christmas decorations (town-src/04b-xmas.js) go up the day after Thanksgiving and come down on January 2, every
// year, at midnight Pacific time (Paige, Dec 13 2026; DEC-041). xmasSeason(ms) is the whole rule; this runs it on its own.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'town-src', '04b-xmas.js'), 'utf8');
const body = /function xmasSeason\(ms\)\{[\s\S]*?return d>thanks\}/.exec(src);
assert.ok(body, 'xmasSeason is in town-src/04b-xmas.js');
const xmasSeason = new Function(body[0] + ';return xmasSeason')();
const at = (iso) => xmasSeason(Date.parse(iso));

test('decorations come down at midnight Pacific on January 2', () => {
  assert.strictEqual(at('2026-12-13T20:00:00Z'), true, 'mid-December');
  assert.strictEqual(at('2026-12-31T23:00:00Z'), true);
  assert.strictEqual(at('2027-01-01T20:00:00Z'), true, 'New Year\'s Day');
  assert.strictEqual(at('2027-01-02T07:59:00Z'), true, '11:59pm Pacific on January 1');
  assert.strictEqual(at('2027-01-02T08:00:00Z'), false, 'midnight Pacific on January 2');
  assert.strictEqual(at('2027-01-02T20:00:00Z'), false);
  assert.strictEqual(at('2027-02-14T20:00:00Z'), false);
  assert.strictEqual(at('2027-07-04T20:00:00Z'), false);
});

test('they go up at midnight Pacific on the day after Thanksgiving, every year', () => {
  // Thanksgiving (fourth Thursday of November): 2026 Nov 26, 2027 Nov 25, 2028 Nov 23, 2029 Nov 22, 2030 Nov 28
  for (const [y, friday] of [[2026, 27], [2027, 26], [2028, 24], [2029, 23], [2030, 29]]) {
    assert.strictEqual(at(`${y}-11-${friday}T07:59:00Z`), false, `${y}: still Thanksgiving in Pacific time`);
    assert.strictEqual(at(`${y}-11-${friday}T08:00:00Z`), true, `${y}: midnight Pacific, the day after`);
    assert.strictEqual(at(`${y}-11-01T20:00:00Z`), false, `${y}: November 1`);
    assert.strictEqual(at(`${y}-11-30T20:00:00Z`), true, `${y}: November 30`);
    assert.strictEqual(at(`${y + 1}-01-02T08:00:00Z`), false, `${y + 1}: January 2`);
  }
});

test('the date override is for testing: local servers and branch previews only', () => {
  assert.ok(src.includes("h==='localhost'||h==='127.0.0.1'||/-git-/.test(h)"), 'the ?xmas= override is limited by host');
  assert.ok(!/contextswitch/.test(src), 'no production host is allowed to override the date');
});

test('decorations leave the rest of the town as it is', () => {
  const code = src.split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  assert.ok(!/\brnd\(/.test(code), 'no draw from the town\'s seeded rnd(): it would move everything built after it');
  assert.ok(!/siteTrack/.test(code), 'no analytics events');
  assert.ok(!/PointLight|SpotLight|DirectionalLight/.test(code), 'no real lights: each one rebuilds every lit shader (#770)');
});
