// The town's analytics calls (Dec 9). SITE_ANALYTICS.md's rule is that events carry no typed text and no page
// content: fixed event names and short fixed tokens only (one property, or two on town_ready since Dec 11). These tests fail if a call is added that could carry
// anything else, so the rule is checked rather than remembered.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', '..', '..', 'town-src');
const EVENTS = ['town_entered', 'town_ready', 'town_slow', 'town_walk_gave_up', 'town_left_loading'];
const PROPS = ['wait', 'place', 'first', 'repeat'];

// town.html is read too: the slow-load watchdog is inline there on purpose, so that it still runs when town.js
// never arrives. An unscanned file would be a hole in the rule below.
const PAGE = path.join(__dirname, '..', '..', '..', 'town.html');
function sources() {
  const out = fs.readdirSync(SRC).filter(f => f.endsWith('.js'))
    .map(f => ({ file: f, text: fs.readFileSync(path.join(SRC, f), 'utf8') }));
  out.push({ file: 'town.html', text: fs.readFileSync(PAGE, 'utf8') });
  return out;
}

function calls() {
  const out = [];
  for (const { file, text } of sources()) {
    const re = /siteTrack\(([^;]*?)\)(?=[;}])/g;
    let m;
    while ((m = re.exec(text))) out.push({ file, args: m[1] });
  }
  return out;
}

test('every town analytics event is sent through window.siteTrack', () => {
  // siteTrack is defined only on the production hosts, and not for a browser that opted out or sends GPC/DNT.
  // Calling umami directly would skip all of that.
  for (const { file, text } of sources()) {
    assert.ok(!/\bumami\b/.test(text), `${file} should not reach umami directly; use window.siteTrack`);
  }
});

test('each call names its event with a literal, and sends at most two fixed properties', () => {
  const found = calls();
  assert.ok(found.length >= EVENTS.length, 'expected the town to send its events');
  for (const { file, args } of found) {
    const ok = /^'[a-z_]+',\s*(null|\{\s*[a-z]+\s*:\s*[A-Za-z_$][\w$]*\s*(,\s*[a-z]+\s*:\s*[A-Za-z_$][\w$]*\s*)?\})$/.test(args.trim());
    assert.ok(ok, `${file}: siteTrack(${args}) must pass a literal event name and null or one or two properties`);
    const name = args.trim().match(/^'([a-z_]+)'/)[1];
    assert.ok(EVENTS.includes(name), `${file}: unknown event ${name}; add it to SITE_ANALYTICS.md and to this test`);
    for (const prop of args.matchAll(/[{,]\s*([a-z]+)\s*:/g)) assert.ok(PROPS.includes(prop[1]), `${file}: unexpected property ${prop[1]}`);
  }
});

test('the events are documented', () => {
  const doc = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'docs', 'product', 'SITE_ANALYTICS.md'), 'utf8');
  for (const e of EVENTS) assert.ok(doc.includes(e), `SITE_ANALYTICS.md does not mention ${e}`);
});
