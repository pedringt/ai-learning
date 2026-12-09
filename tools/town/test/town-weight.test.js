// The town page's size budget (design/town-art-direction-brief.md): under 10 MB for a first visit.
// This is the cheap check that runs on every push: it adds up town.html and every file in the folders the town loads
// from. A file that sits in those folders but is never fetched still counts, so the figure can only err on the high
// side. `make qa-town` measures what a browser really fetches.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..', '..');
const BUDGET_MB = 10;
const SOURCES = ['town.html', 'assets/town', 'assets/models', 'assets/textures', 'assets/sky/sunset.jpg', 'assets/sky/reflect.jpg',
  'assets/vendor/three-r128.min.js', 'assets/vendor/three-r128-GLTFLoader.js', 'assets/vendor/meshopt_decoder-r128.js'];

function sizeOf(p) {
  const st = fs.statSync(p);
  if (!st.isDirectory()) return [[p, st.size]];
  return fs.readdirSync(p).filter((n) => !n.startsWith('.')).flatMap((n) => sizeOf(path.join(p, n)));
}

test('the town stays under its 10 MB budget', () => {
  const files = SOURCES.flatMap((s) => sizeOf(path.join(ROOT, s)));
  const total = files.reduce((a, f) => a + f[1], 0) / 1048576;
  const top = files.sort((a, b) => b[1] - a[1]).slice(0, 5).map((f) => `${path.relative(ROOT, f[0])} ${(f[1] / 1048576).toFixed(2)} MB`).join(', ');
  console.log(`town weight: ${total.toFixed(2)} MB of ${BUDGET_MB} MB in ${files.length} files`);
  assert.ok(total < BUDGET_MB, `the town's files add up to ${total.toFixed(2)} MB, over the ${BUDGET_MB} MB budget. Largest: ${top}`);
});

test('every file the town names exists', () => {
  const html = fs.readFileSync(path.join(ROOT, 'town.html'), 'utf8') + fs.readFileSync(path.join(ROOT, 'assets/town/town.js'), 'utf8');
  const named = [...html.matchAll(/['"](\/assets\/[^'"]+\.[a-z0-9]+)['"]/g)].map((m) => m[1]);
  assert.ok(named.length > 3, 'expected the town to name its vendor scripts and sky pictures');
  for (const n of named) assert.ok(fs.existsSync(path.join(ROOT, n)), `${n} is named by the town but is not in the repo`);
});
