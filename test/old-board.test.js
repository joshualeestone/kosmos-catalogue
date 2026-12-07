'use strict';
/**
 * kosmos#10418: released board engines are asked what they show for the catalogue this checkout builds
 * (tools/old-board.js). These tests download the pinned engines once (cached), so they need the network; a run
 * that cannot fetch or run an engine FAILS, it never skips.
 *
 *   node --test test/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ob = require('../tools/old-board');

const PINS = ob.pins();
const TEXT = ob.builtText();

test('every pinned released engine shows for this build what old-board/ says it shows', async () => {
  const { ok, report } = await ob.check({ text: TEXT });
  assert.ok(ok, '\n' + report.join('\n'));
  // The check ran every pin: one line an engine, each naming teams it listed.
  assert.equal(report.length, PINS.engines.length);
  for (const line of report) assert.match(line, /shows what it showed \(\d+ teams, \d+ roles\)/);
});

test('CONTROL: the build that had the workflow teams in the list old boards read is RED on every engine', async () => {
  // What main built before kosmos-catalogue#19: the three workflow teams sat in "teams".
  const cat = JSON.parse(TEXT);
  assert.ok(Array.isArray(cat.workflowTeams) && cat.workflowTeams.length >= 3, 'this build has no workflow teams to make the control from');
  const keys = cat.workflowTeams.map((t) => t.key);
  cat.teams = cat.teams.concat(cat.workflowTeams);
  cat.workflowTeams = [];
  const { ok, report } = await ob.check({ text: JSON.stringify(cat) });
  assert.equal(ok, false, 'the earlier build passed the check');
  for (const pin of PINS.engines) {
    const at = report.indexOf(`A board on ${pin.version} would show something it does not show today:`);
    assert.ok(at >= 0, `engine ${pin.version} did not report a difference:\n${report.join('\n')}`);
    for (const k of keys) assert.ok(report.some((l) => l.startsWith(`  - team ${k} APPEARS`)), `team ${k} is not reported as appearing`);
  }
});

test('an undeclared ordinary team is red, and the same change with old-board/ rewritten for it is green', async () => {
  const cat = JSON.parse(TEXT);
  const copy = JSON.parse(JSON.stringify(cat.teams[0]));
  copy.key = 'zz-undeclared'; copy.label = 'Undeclared';
  cat.teams.push(copy);
  const text = JSON.stringify(cat);
  const red = await ob.check({ text });
  assert.equal(red.ok, false);
  assert.ok(red.report.some((l) => l.startsWith('  - team zz-undeclared APPEARS')), red.report.join('\n'));
  // Declared: --write into a folder of its own, then the same check reads that folder and is green; this build,
  // which lacks the team, is red against it (so the folder is really what the check read).
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-declared-'));
  try {
    await ob.check({ text, write: true, shownDir: dir });
    assert.deepEqual(fs.readdirSync(dir).sort(), PINS.engines.map((e) => `shown-${e.version}.json`).sort());
    const green = await ob.check({ text, shownDir: dir });
    assert.ok(green.ok, green.report.join('\n'));
    const back = await ob.check({ text: TEXT, shownDir: dir });
    assert.equal(back.ok, false);
    assert.ok(back.report.includes('  - team zz-undeclared DISAPPEARS'), back.report.join('\n'));
    // A shown file that is missing is red, not passed over.
    fs.rmSync(path.join(dir, `shown-${PINS.engines[0].version}.json`));
    const missing = await ob.check({ text, shownDir: dir });
    assert.equal(missing.ok, false);
    assert.ok(missing.report.some((l) => / is missing; run /.test(l)), missing.report.join('\n'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a change of wording a released board shows is red: a team\'s label and blurb, a member\'s title, a role\'s label', async () => {
  const roleOf = (cat, key) => (Array.isArray(cat.roles) ? cat.roles.find((r) => r.key === key) : cat.roles[key]);
  const cases = [
    ['label', (c) => { c.teams[0].label += ' X'; }, `team ${JSON.parse(TEXT).teams[0].key} reads differently`],
    ['blurb', (c) => { c.teams[0].blurb += ' X'; }, `team ${JSON.parse(TEXT).teams[0].key} reads differently`],
    ['member title', (c) => { c.teams[0].members[0].title += ' X'; }, `team ${JSON.parse(TEXT).teams[0].key} reads differently`],
    ['role label', (c) => { roleOf(c, c.teams[0].members[0].role).label += ' X'; }, `role ${JSON.parse(TEXT).teams[0].members[0].role} reads differently`],
  ];
  for (const [name, change, want] of cases) {
    const cat = JSON.parse(TEXT);
    change(cat);
    const { ok, report } = await ob.check({ text: JSON.stringify(cat) });
    assert.equal(ok, false, name + ' was not seen');
    assert.ok(report.some((l) => l.startsWith('  - ' + want)), name + ':\n' + report.join('\n'));
  }
});

test('a catalogue a released board refuses outright fails the check, and --write will not record it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-refused-'));
  try {
    await assert.rejects(ob.check({ text: '{"version":2,"teams":"no"}', write: true, shownDir: dir }), /REFUSES this catalogue|could not be run/);
    assert.deepEqual(fs.readdirSync(dir), []);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a team that disappears, changes its members or loses a role is each named', () => {
  const T = (key, text, members) => ({ key, kind: 'business', group: null, count: members.length, members, text });
  const before = { version: 'x', teams: [T('a', 't1', ['lead:r1']), T('b', 't2', ['lead:r2']), T('c', 't3', ['lead:r1'])], roles: ['r1 m1', 'r2 m2'], groups: ['G'] };
  assert.deepEqual(ob.differences(before, JSON.parse(JSON.stringify(before))), []);
  const now = { version: 'x', teams: [T('c', 't3', ['lead:r1']), T('a', 't9', ['lead:r1', 'two:r3'])], roles: ['r1 CHANGED', 'r3 m3'], groups: ['G', 'H'] };
  const d = ob.differences(before, now);
  for (const want of ['team b DISAPPEARS', 'role r3 APPEARS', 'role r2 DISAPPEARS', 'role r1 reads differently (its label, blurb or instructions)', 'the teams are listed in a different order']) assert.ok(d.includes(want), want + ' missing:\n' + d.join('\n'));
  assert.ok(d.some((l) => l.startsWith('team a CHANGES')) && d.some((l) => l.startsWith('the headings change')), d.join('\n'));
  // Only the mark differs: said as a change of wording.
  const reworded = JSON.parse(JSON.stringify(before)); reworded.teams[1].text = 'other';
  assert.deepEqual(ob.differences(before, reworded), ['team b reads differently (its label, blurb, or a member\'s title, name or portrait)']);
  // A key listed twice is named, never folded into one.
  const twice = JSON.parse(JSON.stringify(before)); twice.teams.push(T('a', 't1', ['lead:r1'])); twice.roles.push('r1 m1');
  const dd = ob.differences(before, twice);
  assert.ok(dd.includes('team a is listed TWICE') && dd.includes('role r1 is listed TWICE'), dd.join('\n'));
});

test('an engine that cannot be run fails the check: nothing passes by skipping', async () => {
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-none-'));
  try {
    assert.throws(() => ob.shownBy(empty, TEXT), /the released engine could not be run/);
  } finally { fs.rmSync(empty, { recursive: true, force: true }); }
});

test('bytes that are not the pinned release are refused', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-sha-'));
  try {
    const f = path.join(dir, 'x.tar.gz');
    fs.writeFileSync(f, 'not the release');
    assert.throws(() => ob.verify(f, PINS.engines[0].sha256, 'engine'), /the pin says/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a host that serves other bytes for a pin: nothing is extracted, nothing is cached, the check throws', async () => {
  const http = require('node:http');
  const server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'application/gzip' }); res.end('these are not the release'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-host-'));
  try {
    const pin = PINS.engines[0];
    await assert.rejects(ob.ensureEngine(pin, `http://127.0.0.1:${server.address().port}`, dir), /the download's sha256 is .* the pin says/);
    assert.deepEqual(fs.readdirSync(dir), []);
    // And a host that answers 404 is a failure too, with the address in it.
    server.removeAllListeners('request');
    server.on('request', (req, res) => { res.writeHead(404); res.end(); });
    await assert.rejects(ob.ensureEngine(pin, `http://127.0.0.1:${server.address().port}`, dir), /answered 404/);
  } finally { server.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a cached engine changed after it was verified is not trusted', async () => {
  const pin = PINS.engines[0];
  const good = path.dirname(await ob.ensureEngine(pin, PINS.base));
  assert.equal(ob.cachedIsGood(good, pin), true);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-cache-'));
  try {
    const copy = path.join(dir, path.basename(good));
    fs.cpSync(good, copy, { recursive: true });
    assert.equal(ob.cachedIsGood(copy, pin), true);
    fs.appendFileSync(path.join(copy, 'app', 'engine', 'teamseed.js'), '\n// changed\n');
    assert.equal(ob.cachedIsGood(copy, pin), false);
    // An added file is seen too, and so is a mark that names only the archive.
    fs.cpSync(good, copy, { recursive: true, force: true });
    fs.writeFileSync(path.join(copy, 'app', 'engine', 'zz-added.js'), '');
    assert.equal(ob.cachedIsGood(copy, pin), false);
    fs.rmSync(path.join(copy, 'app', 'engine', 'zz-added.js'));
    assert.equal(ob.cachedIsGood(copy, pin), true);
    fs.writeFileSync(path.join(copy, 'verified'), pin.sha256 + '\n');
    assert.equal(ob.cachedIsGood(copy, pin), false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the released engine is run with none of this process\'s environment, and its home is the run folder', () => {
  // A stand-in engine that reports what it can see, in the place a team key goes.
  const app = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-env-'));
  process.env.ZZ_OLD_BOARD_SECRET = 'leaked';
  try {
    fs.mkdirSync(path.join(app, 'engine'));
    fs.writeFileSync(path.join(app, 'package.json'), '{"version":"0.0.1"}');
    fs.writeFileSync(path.join(app, 'engine', 'catalogue.js'), "const path = require('node:path');\n"
      + "module.exports = { useKeyForTest() {}, cacheFile: () => path.join(process.env.AGENT_WORKFORCE_DATA, 'catalogue', 'c.json'), rawRoles: () => ({}), groupOrder: () => [] };\n");
    fs.writeFileSync(path.join(app, 'engine', 'teamseed.js'), "const os = require('node:os');\n"
      + "module.exports = { list: () => ({ ok: true, teams: [{ key: String(process.env.ZZ_OLD_BOARD_SECRET) + '|' + (os.homedir() === process.env.AGENT_WORKFORCE_DATA) + '|' + Object.keys(process.env).filter((k) => !k.startsWith('__')).sort().join(','), kind: 'business', count: 0 }] }), detail: () => ({ ok: true, members: [] }) };\n");
    const shown = ob.shownBy(app, TEXT);
    assert.equal(shown.teams[0].key, 'undefined|true|AGENT_WORKFORCE_DATA,HOME,PATH,TMPDIR,USERPROFILE');
  } finally { delete process.env.ZZ_OLD_BOARD_SECRET; fs.rmSync(app, { recursive: true, force: true }); }
});

test('the pins name two different released versions, oldest first', () => {
  const v = PINS.engines.map((e) => e.version.split('.').map(Number));
  const less = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  assert.ok(less(v[0], v[v.length - 1]) < 0, 'the first pin is not older than the last');
});
