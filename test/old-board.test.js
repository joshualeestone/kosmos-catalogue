'use strict';
/**
 * kosmos#10418: released board engines are asked what they list for the catalogue this checkout builds
 * (tools/old-board.js). Red only when an engine refuses the build, when a key appears, disappears or moves to
 * another heading, or when an engine lists a team it could not make. These tests download the pinned engines once (cached), so they need the network; a run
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

/** The report's lines by engine: what follows "A board on <version> would list ..." up to the next engine's line. */
function byEngine(report) {
  const out = new Map(PINS.engines.map((e) => [e.version, null]));
  let at = null;
  for (const l of report) {
    const m = /^A board on (\S+) (?:would list something|lists a team it could not make)/.exec(l) || /^(\d+\.\d+\.\d+): /.exec(l);
    if (m) { at = m[1]; if (/^A board on/.test(l) && !out.get(at)) out.set(at, []); continue; }
    if (at && out.get(at) && l.startsWith('  - ')) out.get(at).push(l.slice(4));
  }
  return out;
}
/** Asserts EVERY pinned engine reports a difference starting with want. */
function everyEngineSays(report, want, what) {
  for (const [version, lines] of byEngine(report)) {
    assert.ok(lines && lines.some((l) => l.startsWith(want)), `${what}: engine ${version} does not say "${want}":\n${report.join('\n')}`);
  }
}

test('every pinned released engine lists for this build what old-board/ says it lists', async () => {
  const { ok, report } = await ob.check({ text: TEXT });
  assert.ok(ok, '\n' + report.join('\n'));
  // The check ran every pin: one line an engine, each naming teams it listed.
  assert.equal(report.length, PINS.engines.length);
  for (const line of report) assert.match(line, /lists what it listed \(\d+ teams, \d+ roles\)/);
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
  for (const k of keys) everyEngineSays(report, `team ${k} APPEARS`, 'control');
});

test('an undeclared ordinary team is red, and the same change with old-board/ rewritten for it is green', async () => {
  const cat = JSON.parse(TEXT);
  const copy = JSON.parse(JSON.stringify(cat.teams[0]));
  copy.key = 'zz-undeclared'; copy.label = 'Undeclared';
  cat.teams.push(copy);
  const text = JSON.stringify(cat);
  const red = await ob.check({ text });
  assert.equal(red.ok, false);
  everyEngineSays(red.report, 'team zz-undeclared APPEARS', 'undeclared');
  // The guidance for a plain difference: how to declare it, and nothing about a team that cannot be made.
  assert.ok(red.report.some((l) => l.includes('node tools/old-board.js --write')), red.report.join('\n'));
  assert.ok(!red.report.some((l) => /cannot be declared|could not make/.test(l)), red.report.join('\n'));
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
    everyEngineSays(back.report, 'team zz-undeclared DISAPPEARS', 'declared, then gone');
    // A shown file that is missing is red, not passed over.
    fs.rmSync(path.join(dir, `shown-${PINS.engines[0].version}.json`));
    const missing = await ob.check({ text, shownDir: dir });
    assert.equal(missing.ok, false);
    assert.ok(missing.report.some((l) => / is missing; run /.test(l)), missing.report.join('\n'));
    // A shown file that is another engine's (copied under the wrong name) is red too.
    const [a, b] = PINS.engines;
    fs.copyFileSync(path.join(dir, `shown-${b.version}.json`), path.join(dir, `shown-${a.version}.json`));
    const wrong = await ob.check({ text, shownDir: dir });
    assert.equal(wrong.ok, false);
    assert.ok(wrong.report.some((l) => l.endsWith(`says it is what ${b.version} showed`)), wrong.report.join('\n'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('what is NOT a difference in kind stays green with nothing to run: wording, a portrait, a member, an order', async () => {
  const first = JSON.parse(TEXT);
  const role = first.teams[0].members[0].role;
  const roleOf = (cat, key) => cat.roles.find((r) => r.key === key);
  const withFace = first.teams.findIndex((t) => t.members.some((m) => m.avatar && m.avatar.imageSha256));
  assert.ok(withFace >= 0, 'no listed team has a portrait to change');
  const cases = [
    ['team label and blurb', (c) => { c.teams[0].label += ' X'; c.teams[0].blurb += ' X'; }],
    ['member title', (c) => { c.teams[0].members[0].title += ' X'; }],
    ['portrait hash', (c) => { const m = c.teams[withFace].members.find((x) => x.avatar && x.avatar.imageSha256); m.avatar.imageSha256 = m.avatar.imageSha256.replace(/^./, (ch) => (ch === '0' ? '1' : '0')); }],
    ['role label and blurb', (c) => { roleOf(c, role).label += ' X'; roleOf(c, role).blurb += ' X'; }],
    ['roles in another order', (c) => { c.roles.reverse(); }],
    ['teams in another order', (c) => { c.teams.reverse(); }],
  ];
  for (const [name, change] of cases) {
    const cat = JSON.parse(TEXT);
    const before = JSON.stringify(cat);
    change(cat);
    assert.notEqual(JSON.stringify(cat), before, name + ' changed nothing');
    const { ok, report } = await ob.check({ text: JSON.stringify(cat) });
    assert.ok(ok, name + ' went red:\n' + report.join('\n'));
  }
});

test('a difference in kind is red on every engine: a role that appears, leaves or moves heading, a team that leaves', async () => {
  const first = JSON.parse(TEXT);
  const unused = first.roles.find((r) => !first.teams.some((t) => t.members.some((m) => m.role === r.key)) && !(first.workflowTeams || []).some((t) => t.members.some((m) => m.role === r.key)));
  assert.ok(unused, 'every role is used by a team, so none can be removed alone');
  const other = first.roles.find((r) => r.group !== unused.group).group;
  const cases = [
    ['role appears', (c) => { c.roles.push({ ...c.roles.find((r) => r.key === unused.key), key: 'zz-new-role', label: 'New' }); }, 'role zz-new-role APPEARS'],
    ['role disappears', (c) => { c.roles = c.roles.filter((r) => r.key !== unused.key); c.kosmosRoles = (c.kosmosRoles || []).filter((k) => k !== unused.key); }, `role ${unused.key} DISAPPEARS`],
    ['role moves heading', (c) => { c.roles.find((r) => r.key === unused.key).group = other; }, `role ${unused.key} MOVES`],
    ['team disappears', (c) => { c.teams.shift(); }, `team ${first.teams[0].key} DISAPPEARS`],
  ];
  for (const [name, change, want] of cases) {
    const cat = JSON.parse(TEXT);
    change(cat);
    const { ok, report } = await ob.check({ text: JSON.stringify(cat) });
    assert.equal(ok, false, name + ' was not seen');
    everyEngineSays(report, want, name);
  }
});

test('a catalogue a released board refuses outright fails the check, and --write will not record it', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-refused-'));
  try {
    // Two leads in one team: every engine refuses the whole catalogue, and the error carries the engine's own reason.
    const cat = JSON.parse(TEXT);
    cat.teams[0].members[1].role = cat.teams[0].members[0].role;
    cat.teams[0].members[1].reportsTo = null;
    const bad = JSON.stringify(cat);
    await assert.rejects(ob.check({ text: bad, write: true, shownDir: dir }), /REFUSES this catalogue: .*is not a lead and 1 to 5 reports/);
    assert.deepEqual(fs.readdirSync(dir), []);
    await assert.rejects(ob.check({ text: bad }), /REFUSES this catalogue/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a team a released board lists but could not make is red on every engine, and --write refuses to record it', async () => {
  // A member whose role no engine has: the file is accepted and the team listed; only making it would fail.
  const cat = JSON.parse(TEXT);
  const key = cat.teams[0].key;
  cat.teams[0].members[1].role = 'zz-unknown-role';
  const text = JSON.stringify(cat);
  const { ok, report } = await ob.check({ text });
  assert.equal(ok, false, 'a team that cannot be made passed');
  everyEngineSays(report, `team ${key} CANNOT BE MADE: `, 'unmakeable');
  // The author is told to fix the team, and is NOT sent to --write, which would refuse.
  assert.ok(report.some((l) => l.startsWith('A team a released board cannot make cannot be declared')), report.join('\n'));
  assert.ok(!report.some((l) => l.includes('--write')), report.join('\n'));
  // Both at once (a team that cannot be made, and a new one): each is said, with its own guidance.
  const both = JSON.parse(text);
  both.teams.push({ ...JSON.parse(JSON.stringify(both.teams[2])), key: 'zz-also-new' });
  const mixed = await ob.check({ text: JSON.stringify(both) });
  everyEngineSays(mixed.report, `team ${key} CANNOT BE MADE: `, 'mixed');
  everyEngineSays(mixed.report, 'team zz-also-new APPEARS', 'mixed');
  assert.ok(mixed.report.some((l) => l.startsWith('A team a released board cannot make cannot be declared')) && mixed.report.some((l) => l.includes('--write')), mixed.report.join('\n'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-unmakeable-'));
  try {
    await assert.rejects(ob.check({ text, write: true, shownDir: dir }), /nothing written: .*CANNOT BE MADE/);
    assert.deepEqual(fs.readdirSync(dir), []);
    // Declared against a folder written from the good build, it is still red: not a state a shown file can hold.
    await ob.check({ text: TEXT, write: true, shownDir: dir });
    assert.equal((await ob.check({ text, shownDir: dir })).ok, false);
    // With no shown file at all the team that cannot be made is still said, before the author is sent to --write.
    const none = await ob.check({ text, shownDir: path.join(dir, 'empty') });
    everyEngineSays(none.report, `team ${key} CANNOT BE MADE: `, 'no shown file');
    assert.ok(none.report.some((l) => l.endsWith(' is missing')) && !none.report.some((l) => l.includes('--write')), none.report.join('\n'));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('--write writes every shown file or none: when the last engine cannot be fetched, the first one\'s file is not written', async () => {
  const h = await host((req, res) => { res.writeHead(404); res.end(); });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-allornone-'));
  try {
    // The real cache: every engine but the last is found there and answers. The last is given a tree no copy has,
    // so it must be fetched, and the host has nothing.
    const engines = PINS.engines.map((e, i) => (i === PINS.engines.length - 1 ? { ...e, tree: '0'.repeat(64) } : e));
    for (const pin of PINS.engines) await ob.ensureEngine(pin, PINS.base);
    const before = h.count();
    await assert.rejects(ob.check({ text: TEXT, write: true, shownDir: dir, from: { base: h.base, engines } }), new RegExp(`engine ${engines[engines.length - 1].version}: .*answered 404`));
    assert.equal(h.count(), before + 1, 'only the last engine should have been asked of the host');
    assert.deepEqual(fs.readdirSync(dir), []);
    // The good copy of the last engine in the real cache is still there and still good.
    assert.equal(ob.cachedIsGood(path.dirname(await ob.ensureEngine(PINS.engines[PINS.engines.length - 1], PINS.base)), PINS.engines[PINS.engines.length - 1]), true);
  } finally { h.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('each difference in kind is named, and nothing else is one', () => {
  const T = (key, kind, group) => ({ key, kind, group });
  const R = (key, group) => ({ key, group });
  const before = { version: 'x', teams: [T('a', 'business', 'G'), T('b', 'business', 'G'), T('c', 'personal', null)], roles: [R('r1', 'G'), R('r2', 'G')], groups: ['G', 'H'] };
  assert.deepEqual(ob.differences(before, JSON.parse(JSON.stringify(before))), []);
  // Order is not a difference, in any of the three lists.
  assert.deepEqual(ob.differences(before, { version: 'x', teams: before.teams.slice().reverse(), roles: before.roles.slice().reverse(), groups: ['H', 'G'] }), []);
  const now = { version: 'x', teams: [T('a', 'business', 'H'), T('c', 'business', null), T('d', 'personal', null)], roles: [R('r1', 'H'), R('r3', 'G')], groups: ['G', 'K'] };
  assert.deepEqual(ob.differences(before, now).sort(), [
    'heading "H" DISAPPEARS', 'heading "K" APPEARS',
    'role r1 MOVES: was "G", now "H"', 'role r2 DISAPPEARS', 'role r3 APPEARS ("G")',
    'team a MOVES: was business, under "G", now business, under "H"', 'team b DISAPPEARS',
    'team c MOVES: was personal, now business', 'team d APPEARS (personal)',
  ].sort());
  // A place that is missing on one side is a move, never "equal to anything".
  assert.deepEqual(ob.differences({ ...before, teams: [T('c', 'personal', null)] }, { ...before, teams: [T('c', 'personal', 'G')] }), ['team c MOVES: was personal, now personal, under "G"']);
  assert.deepEqual(ob.differences({ ...before, teams: [T('c', null, null)] }, { ...before, teams: [T('c', 'business', null)] }), ['team c MOVES: was null, now business']);
  assert.deepEqual(ob.differences({ ...before, roles: [R('r1', null)] }, { ...before, roles: [R('r1', 'G')] }), ['role r1 MOVES: was null, now "G"']);
  // A key listed twice is named, never folded into one.
  const twice = JSON.parse(JSON.stringify(before)); twice.teams.push(T('a', 'business', 'G')); twice.roles.push(R('r1', 'G'));
  assert.deepEqual(ob.differences(before, twice), ['team a is listed TWICE', 'role r1 is listed TWICE']);
});

test('the shown file is sorted by key, so the catalogue\'s order never changes it', () => {
  const a = { version: 'x', teams: [{ key: 'b', kind: 'k', group: null }, { key: 'a', kind: 'k', group: null }], roles: [{ key: 'z', group: 'G' }, { key: 'y', group: 'G' }], groups: ['H', 'G'] };
  const b = { version: 'x', teams: a.teams.slice().reverse(), roles: a.roles.slice().reverse(), groups: ['G', 'H'] };
  assert.equal(ob.format(a), ob.format(b));
  assert.deepEqual(JSON.parse(ob.format(a)).teams.map((t) => t.key), ['a', 'b']);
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

/** A local host: handler(req, res, n) with n the request's number, from 1. Returns { base, close, count }. */
async function host(handler) {
  const http = require('node:http');
  let n = 0;
  const server = http.createServer((req, res) => handler(req, res, ++n));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close(), count: () => n };
}
const sha = (buf) => require('node:crypto').createHash('sha256').update(buf).digest('hex');

test('a host that serves other bytes for a pin: nothing is extracted, nothing is cached, the check throws', async () => {
  const h = await host((req, res, n) => { if (n === 1) { res.writeHead(200); res.end('these are not the release'); } else { res.writeHead(404); res.end(); } });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-host-'));
  try {
    const pin = PINS.engines[0];
    await assert.rejects(ob.ensureEngine(pin, h.base, dir), /the download's sha256 is .* the pin says/);
    assert.deepEqual(fs.readdirSync(dir), []);
    // A host that says the archive is not there is a failure with the address in it, asked once.
    await assert.rejects(ob.ensureEngine(pin, h.base, dir), /answered 404/);
    assert.equal(h.count(), 2);
    // And the whole check stops on it: an engine that cannot be fetched is never passed over.
    await assert.rejects(ob.check({ text: TEXT, cache: dir, from: { base: h.base, engines: PINS.engines } }), /answered 404/);
  } finally { h.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a host that fails twice and then answers is asked a third time; one that keeps failing is given up on', async () => {
  const h = await host((req, res, n) => { if (n < 3) { res.writeHead(503); res.end(); } else { res.writeHead(200); res.end('third'); } });
  try {
    assert.equal(String(await ob.download(h.base + '/x', { pauseMs: 5 })), 'third');
    assert.equal(h.count(), 3);
  } finally { h.close(); }
  // Busy (429) and timed out (408) are asked again; a plain "not there" is not.
  for (const [status, asked] of [[429, 2], [408, 2], [404, 1], [403, 1]]) {
    const b = await host((req, res, n) => { if (n === 1) { res.writeHead(status); res.end(); } else { res.writeHead(200); res.end('ok'); } });
    try {
      if (asked === 2) assert.equal(String(await ob.download(b.base + '/x', { pauseMs: 5 })), 'ok');
      else await assert.rejects(ob.download(b.base + '/x', { pauseMs: 5 }), new RegExp('answered ' + status));
      assert.equal(b.count(), asked, 'status ' + status);
    } finally { b.close(); }
  }
  const down = await host((req, res) => { res.writeHead(503); res.end(); });
  try {
    await assert.rejects(ob.download(down.base + '/x', { pauseMs: 5 }), /answered 503/);
    assert.equal(down.count(), 3);
  } finally { down.close(); }
});

test('an archive with the right hash but another version inside, or other files than the pinned tree, is refused', async () => {
  const { spawnSync } = require('node:child_process');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-arc-'));
  try {
    fs.mkdirSync(path.join(work, 'src', 'app', 'engine'), { recursive: true });
    fs.writeFileSync(path.join(work, 'src', 'app', 'engine', 'catalogue.js'), 'module.exports = {};\n');
    fs.writeFileSync(path.join(work, 'src', 'app', 'package.json'), '{"version":"9.9.9"}');
    const tgz = path.join(work, 'k.tar.gz');
    const t = spawnSync('tar', ['-czf', tgz, '-C', path.join(work, 'src'), 'app'], { encoding: 'utf8' });
    assert.equal(t.status, 0, t.stderr);
    const bytes = fs.readFileSync(tgz);
    const h = await host((req, res) => { res.writeHead(200); res.end(bytes); });
    try {
      const cache = path.join(work, 'cache');
      const tree = ob.treeHash(path.join(work, 'src', 'app'));
      await assert.rejects(ob.ensureEngine({ version: '1.2.3', artifact: 'k.tar.gz', sha256: sha(bytes), tree }, h.base, cache), /the archive holds version 9\.9\.9/);
      await assert.rejects(ob.ensureEngine({ version: '9.9.9', artifact: 'k.tar.gz', sha256: sha(bytes), tree: 'f'.repeat(64) }, h.base, cache), /its extracted files hash to .* the pin's tree says f{64}/);
      assert.deepEqual(fs.readdirSync(cache), []);
      // The control: the same archive with its true version and tree is accepted and cached.
      const app = await ob.ensureEngine({ version: '9.9.9', artifact: 'k.tar.gz', sha256: sha(bytes), tree }, h.base, cache);
      assert.ok(fs.existsSync(path.join(app, 'engine', 'catalogue.js')));
      const before = h.count();
      await ob.ensureEngine({ version: '9.9.9', artifact: 'k.tar.gz', sha256: sha(bytes), tree }, h.base, cache);
      assert.equal(h.count(), before, 'a good cached engine was downloaded again');
      // The copy in the cache is then changed: it is not run, it is fetched again and replaced by the true files.
      fs.appendFileSync(path.join(app, 'engine', 'catalogue.js'), '// tampered\n');
      const again = await ob.ensureEngine({ version: '9.9.9', artifact: 'k.tar.gz', sha256: sha(bytes), tree }, h.base, cache);
      assert.equal(h.count(), before + 1, 'a tampered cached engine was not fetched again');
      assert.equal(again, app);
      assert.equal(fs.readFileSync(path.join(app, 'engine', 'catalogue.js'), 'utf8'), 'module.exports = {};\n');
      assert.equal(ob.treeHash(app), tree);
    } finally { h.close(); }
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
});

test('a cached engine changed after it was verified is not trusted, whatever the cache says about itself', async () => {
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
    // Nothing written inside the cache can vouch for it: the hash it must have comes from old-boards.json.
    fs.writeFileSync(path.join(copy, 'verified'), pin.sha256 + ' ' + ob.treeHash(path.join(copy, 'app')) + '\n');
    assert.equal(ob.cachedIsGood(copy, pin), false);
    // An added file is seen too.
    fs.cpSync(good, copy, { recursive: true, force: true });
    fs.writeFileSync(path.join(copy, 'app', 'engine', 'zz-added.js'), '');
    assert.equal(ob.cachedIsGood(copy, pin), false);
    fs.rmSync(path.join(copy, 'app', 'engine', 'zz-added.js'));
    assert.equal(ob.cachedIsGood(copy, pin), true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the pins file is refused when an engine is dropped, repeated, or loses a hash', () => {
  const good = () => JSON.parse(JSON.stringify(PINS));
  assert.doesNotThrow(() => ob.pins(good()));
  const bad = [
    // Down to ONE engine, however many are pinned: --add-pin adds a third, and losing one of three is allowed.
    [(p) => { p.engines.length = 1; }, /at least two engines/],
    [(p) => { p.engines[1].version = p.engines[0].version; }, /one version twice/],
    [(p) => { p.base = p.base.replace('https:', 'http:'); }, /https address/],
    [(p) => { p.engines[0].sha256 = p.engines[0].sha256.slice(1); }, /a pin needs/],
    [(p) => { delete p.engines[1].tree; }, /a pin needs/],
    [(p) => { p.engines[0].artifact = '../x.tar.gz'; }, /a pin needs/],
    [(p) => { p.engines[0].version = '1.2'; }, /a pin needs/],
  ];
  for (const [change, want] of bad) { const p = good(); change(p); assert.throws(() => ob.pins(p), want); }
});

test('the released engine is run with none of this process\'s environment, and its home is the run folder', () => {
  // A stand-in engine that reports what it can see, in the place a team key goes.
  const app = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-env-'));
  process.env.ZZ_OLD_BOARD_SECRET = 'leaked';
  try {
    fs.mkdirSync(path.join(app, 'engine'));
    fs.writeFileSync(path.join(app, 'package.json'), '{"version":"0.0.1"}');
    fs.writeFileSync(path.join(app, 'engine', 'catalogue.js'), "const path = require('node:path');\n"
      + "module.exports = { useKeyForTest() {}, cacheFile: () => path.join(process.env.AGENT_WORKFORCE_DATA, 'catalogue', 'c.json'), memberProblem: () => null, rawRoles: () => [], groupOrder: () => [] };\n");
    fs.writeFileSync(path.join(app, 'engine', 'teamseed.js'), "const os = require('node:os');\n"
      + "module.exports = { list: () => ({ ok: true, teams: [{ key: String(process.env.ZZ_OLD_BOARD_SECRET) + '|' + (os.homedir() === process.env.AGENT_WORKFORCE_DATA) + '|' + Object.keys(process.env).filter((k) => !k.startsWith('__')).sort().join(','), kind: 'business', count: 0 }] }), detail: () => ({ ok: true, members: [] }) };\n");
    const shown = ob.shownBy(app, TEXT);
    assert.equal(shown.teams[0].key, 'undefined|true|AGENT_WORKFORCE_DATA,HOME,PATH,TMPDIR,USERPROFILE');
    // A listing far past 64 KB arrives whole (an exit straight after a write to a pipe would cut it there on a Mac).
    const tf = path.join(app, 'engine', 'teamseed.js');
    fs.writeFileSync(tf, "module.exports = { list: () => ({ ok: true, teams: Array.from({ length: 5000 }, (_, i) => ({ key: 'team-with-a-long-key-' + i, kind: 'business' })) }), detail: () => ({ ok: true, members: [] }) };\n");
    const big = ob.shownBy(app, TEXT);
    assert.equal(big.teams.length, 5000);
    assert.equal(big.teams[4999].key, 'team-with-a-long-key-4999');
    // An engine that has no way to say whether a team can be made is not passed over: the check stops.
    const cf = path.join(app, 'engine', 'catalogue.js');
    fs.writeFileSync(cf, fs.readFileSync(cf, 'utf8').replace('memberProblem: () => null, ', ''));
    assert.throws(() => ob.shownBy(app, TEXT), /could not be run: .*has no memberProblem/);
  } finally { delete process.env.ZZ_OLD_BOARD_SECRET; fs.rmSync(app, { recursive: true, force: true }); }
});

test('the command line: green exits 0, a mistyped flag runs nothing and exits 2, --tree refuses a bad pin', () => {
  const { spawnSync } = require('node:child_process');
  const tool = path.join(__dirname, '..', 'tools', 'old-board.js');
  const run = (...args) => spawnSync(process.execPath, [tool, ...args], { encoding: 'utf8', timeout: 120000 });
  const green = run();
  assert.equal(green.status, 0, green.stdout + green.stderr);
  assert.equal(green.stdout.trim().split('\n').length, PINS.engines.length);
  const typo = run('--wirte');
  assert.equal(typo.status, 2);
  assert.match(typo.stderr, /^usage: /);
  assert.equal(typo.stdout, '');
  // A bad flag after a good one is refused too, and nothing is written.
  const second = run('--write', '--bogus');
  assert.equal(second.status, 2);
  assert.equal(second.stdout, '');
  const tree = run('--tree', '1.2.3', '../x.tar.gz', 'a'.repeat(64));
  assert.equal(tree.status, 1);
  assert.match(tree.stderr, /a pin needs/);
});

/* ---- the pin watch: production moving past the newest pin ---- */

const DAY = 86400000;
const NOW = Date.parse('2026-12-10T00:00:00Z');
const P2 = { base: 'https://example.invalid', engines: [{ version: '0.7.16' }, { version: '0.8.51' }] };

test('pin watch: current is ok; newer is a warning for 3 days from the release\'s build, then red; each names the one command', () => {
  assert.equal(ob.GRACE_DAYS, 3);
  const v = (prod) => ob.pinVerdict(P2, prod, NOW);
  assert.equal(v({ version: '0.8.51', builtAt: NOW - 30 * DAY }).level, 'ok');
  // Older than the newest pin (a rollback) is not this check's business.
  assert.equal(v({ version: '0.8.50', builtAt: NOW - 30 * DAY }).level, 'ok');
  const fresh = v({ version: '0.8.52', builtAt: NOW - 1 * DAY });
  assert.equal(fresh.level, 'warning');
  assert.ok(fresh.lines.some((l) => l.includes('node tools/old-board.js --add-pin')) && fresh.lines.some((l) => /0\.8\.52 was built 1 day ago; this turns red 3 days after its build/.test(l)), fresh.lines.join('\n'));
  // The edge, both sides.
  assert.equal(v({ version: '0.8.52', builtAt: NOW - 3 * DAY + 1000 }).level, 'warning');
  const late = v({ version: '0.8.52', builtAt: NOW - 3 * DAY });
  assert.equal(late.level, 'red');
  assert.ok(late.lines.some((l) => l.includes('node tools/old-board.js --add-pin')) && late.lines[0].includes('Production serves 0.8.52 and the newest pinned engine is 0.8.51'), late.lines.join('\n'));
  // The warning says when it turns red; the red says what to do if the command fails.
  assert.ok(fresh.lines.some((l) => l.includes('at 2026-12-12 00:00 UTC')), fresh.lines.join('\n'));
  assert.ok(late.lines.some((l) => l.includes('If that command fails')) && !fresh.lines.some((l) => l.includes('If that command fails')));
  // A build time in the future is no date at all, and it says so (never "built less than a day ago").
  const future = v({ version: '0.8.52', builtAt: NOW + 1000 });
  assert.equal(future.level, 'warning');
  assert.ok(future.lines.some((l) => l.includes('its build time is in the future')) && !future.lines.some((l) => / ago/.test(l)), future.lines.join('\n'));
  // Far in the future too: it never counts down to red.
  assert.equal(v({ version: '0.8.52', builtAt: NOW + 30 * DAY }).level, 'warning');
  // No date in any shape (absent, not a number) is a warning, never a throw and never red.
  for (const builtAt of [undefined, NaN, 'yesterday']) assert.equal(v({ version: '0.8.52', builtAt }).level, 'warning', String(builtAt));
  // The way out: a release recorded as not askable is a warning however old it is, and says it is not covered.
  const recorded = ob.pinVerdict({ ...P2, notAsked: [{ version: '0.8.52', why: 'its engine has no team listing module' }] }, { version: '0.8.52', builtAt: NOW - 30 * DAY }, NOW);
  assert.equal(recorded.level, 'warning');
  assert.ok(recorded.lines.some((l) => l.includes('its engine has no team listing module')) && recorded.lines.some((l) => l.includes('NOT covered')), recorded.lines.join('\n'));
  // It still names the command, so a repaired check is followed by a pin.
  assert.ok(recorded.lines.some((l) => l.includes('node tools/old-board.js --add-pin')), recorded.lines.join('\n'));
  // It covers that version only: the next release is red again.
  assert.equal(ob.pinVerdict({ ...P2, notAsked: [{ version: '0.8.52', why: 'its engine has no team listing module' }] }, { version: '0.8.53', builtAt: NOW - 30 * DAY }, NOW).level, 'red');
  assert.ok(late.lines.some((l) => l.includes('under notAsked in old-boards.json')));
  // Both say where to run it; the red also says what to do when main already has the pin.
  assert.ok(fresh.lines.some((l) => l.includes('ON MAIN')) && late.lines.some((l) => l.includes('ON MAIN')));
  assert.ok(late.lines.some((l) => l.includes('bring main into your branch')), late.lines.join('\n'));
  // Versions compare as numbers, not as text: 0.8.100 is newer than 0.8.51, 0.10.0 newer than 0.9.9.
  assert.equal(v({ version: '0.8.100', builtAt: NOW - 9 * DAY }).level, 'red');
  assert.equal(ob.pinVerdict({ engines: [{ version: '0.9.9' }, { version: '0.7.16' }] }, { version: '0.10.0', builtAt: NOW - 9 * DAY }, NOW).level, 'red');
  // The newest pin is the highest version, wherever it sits in the list.
  assert.equal(ob.pinVerdict({ engines: [{ version: '0.8.52' }, { version: '0.7.16' }] }, { version: '0.8.52', builtAt: NOW - 9 * DAY }, NOW).level, 'ok');
});

test('pin watch: what cannot be read is a warning that says so, never ok and never red', () => {
  const noDate = ob.pinVerdict(P2, { version: '0.8.52', builtAt: null }, NOW);
  assert.equal(noDate.level, 'warning');
  assert.ok(noDate.lines.some((l) => l.includes('could not be read')) && noDate.lines.some((l) => l.includes('--add-pin')), noDate.lines.join('\n'));
  // It says why there is no date.
  assert.ok(ob.pinVerdict(P2, { version: '0.8.52', builtAt: null, noDate: 'the pointer names no manifest' }, NOW).lines.some((l) => l.includes('(the pointer names no manifest)')));
  const unread = ob.pinVerdict(P2, { unreadable: 'the production pointer: answered 503' }, NOW);
  assert.equal(unread.level, 'warning');
  assert.match(unread.lines[0], /^old-board pins NOT CHECKED: the production pointer: answered 503$/);
  assert.ok(!unread.lines.some((l) => /current/.test(l)), unread.lines.join('\n'));
});

/** A stand-in release host: latest.json, the manifest it names, and archives by name. */
async function releaseHost(files) {
  return host((req, res) => {
    const name = req.url.split('?')[0].replace(/^\//, '');
    if (!(name in files)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200); res.end(files[name]);
  });
}

test('pin watch: the served pointer and its manifest are read whole; a pointer that is not a pointer is a warning', async () => {
  const pointer = { version: '0.8.52', artifact: 'kosmos-0.8.52-arm64.tar.gz', sha256: 'a'.repeat(64), manifest: 'kosmos-0.8.52-arm64.manifest.json' };
  const manifest = { version: '0.8.52', sha256: 'a'.repeat(64), built: { at: new Date(NOW - 5 * DAY).toISOString() } };
  const cases = [
    ['a good pointer and manifest, built five days ago', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify(manifest) }, 'red'],
    ['the manifest is for other bytes: its date is not trusted', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify({ ...manifest, sha256: 'b'.repeat(64) }) }, 'warning'],
    ['the manifest is for another version: its date is not trusted', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify({ ...manifest, version: '0.8.53' }) }, 'warning'],
    ['a build time that is not a full UTC instant', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify({ ...manifest, built: { at: '2026' } }) }, 'warning'],
    ['a build time with no zone', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify({ ...manifest, built: { at: '2026-12-01T00:00:00' } }) }, 'warning'],
    ['a build time in the future', { 'latest.json': JSON.stringify(pointer), [pointer.manifest]: JSON.stringify({ ...manifest, built: { at: new Date(NOW + 30 * DAY).toISOString() } }) }, 'warning'],
    ['no manifest served', { 'latest.json': JSON.stringify(pointer) }, 'warning'],
    ['a page where the pointer should be', { 'latest.json': '<html>not found</html>' }, 'warning'],
    ['JSON that is not a pointer', { 'latest.json': '{"hello":1}' }, 'warning'],
    ['a pointer cut short', { 'latest.json': JSON.stringify(pointer).slice(0, 40) }, 'warning'],
    ['nothing served at all', {}, 'warning'],
  ];
  for (const [name, files, want] of cases) {
    const h = await releaseHost(files);
    try {
      const got = await ob.pinCheck({ from: { base: h.base, engines: P2.engines }, now: NOW });
      assert.equal(got.level, want, name + ': ' + got.lines.join(' | '));
      if (want === 'warning' && !('latest.json' in files && files['latest.json'] === JSON.stringify(pointer))) assert.match(got.lines[0], /^old-board pins NOT CHECKED: /, name);
    } finally { h.close(); }
  }
});

test('--add-pin pins what production serves from its own bytes and writes only its shown file; every refusal writes nothing', async () => {
  const { spawnSync } = require('node:child_process');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-addpin-'));
  try {
    // Stand-in releases whose engine lists one team named after its version; 4.0.0's engine cannot be asked, and
    // 5.0.0's lists a team it cannot make.
    const files = {}; const made = {};
    for (const version of ['1.0.0', '2.0.0', '3.0.0', '4.0.0', '5.0.0', '6.0.0', '2.0.9', '2.0.10']) {
      const src = path.join(work, 'src-' + version);
      fs.mkdirSync(path.join(src, 'app', 'engine'), { recursive: true });
      fs.writeFileSync(path.join(src, 'app', 'package.json'), JSON.stringify({ version }));
      const problem = version === '4.0.0' ? '' : version === '5.0.0' ? "memberProblem: () => 'no such role', " : 'memberProblem: () => null, ';
      fs.writeFileSync(path.join(src, 'app', 'engine', 'catalogue.js'), "const path = require('node:path');\n"
        + "module.exports = { useKeyForTest() {}, cacheFile: () => path.join(process.env.AGENT_WORKFORCE_DATA, 'catalogue', 'c.json'), " + problem + "rawRoles: () => [{ key: 'r', group: 'G' }], groupOrder: () => ['G'] };\n");
      fs.writeFileSync(path.join(src, 'app', 'engine', 'teamseed.js'), "module.exports = { list: () => ({ ok: true, teams: [{ key: 'team-of-" + version + "', kind: 'business' }] }), detail: () => ({ ok: true, members: [{ name: 'A', role: 'r' }] }) };\n");
      const name = `kosmos-${version}-arm64.tar.gz`;
      const tgz = path.join(work, name);
      assert.equal(spawnSync('tar', ['-czf', tgz, '-C', src, 'app']).status, 0);
      files[name] = fs.readFileSync(tgz);
      made[version] = { version, artifact: name, sha256: sha(files[name]), tree: ob.treeHash(path.join(src, 'app')) };
    }
    const pointerTo = (version, over = {}) => JSON.stringify({ version, artifact: made[version].artifact, sha256: made[version].sha256, ...over });
    /** One try: a fresh pins file and shown folder holding 1.0.0 and 2.0.0 (plus `pinned`), production as given. */
    const attempt = async (name, latest, { pinned = [], before = () => {} } = {}) => {
      const h = await releaseHost({ ...files, 'latest.json': latest });
      try {
        const pinsFile = path.join(work, name + '.json'), shownDir = path.join(work, name + '-shown'), cache = path.join(work, 'cache');
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], made['2.0.0'], ...pinned.map((v) => made[v])] };
        fs.writeFileSync(pinsFile, JSON.stringify(from));
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        before({ shownDir });
        const snapshot = () => JSON.stringify([fs.readFileSync(pinsFile, 'utf8'), fs.readdirSync(shownDir).sort().map((f) => [f, fs.statSync(path.join(shownDir, f)).isDirectory() ? 'a folder' : fs.readFileSync(path.join(shownDir, f), 'utf8')])]);
        const was = snapshot();
        let lines, error;
        try { lines = await ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT }); } catch (e) { error = e; }
        return { lines, error, untouched: snapshot() === was, pinsFile, shownDir, cache, from, base: h.base };
      } finally { h.close(); }
    };

    // The good case. The two shown files already there are marked first: --add-pin must not rewrite them.
    const good = await attempt('good', pointerTo('3.0.0'));
    assert.ifError(good.error);
    assert.equal(good.lines[0], 'pinned 3.0.0 (kosmos-3.0.0-arm64.tar.gz)');
    const after = ob.pins(JSON.parse(fs.readFileSync(good.pinsFile, 'utf8')));
    assert.deepEqual(after.engines.map((e) => e.version), ['1.0.0', '2.0.0', '3.0.0']);
    assert.deepEqual({ ...after.engines[2], why: '' }, { ...made['3.0.0'], rolling: true, why: '' });
    assert.deepEqual(fs.readdirSync(good.shownDir).sort(), ['shown-1.0.0.json', 'shown-2.0.0.json', 'shown-3.0.0.json']);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(good.shownDir, 'shown-3.0.0.json'), 'utf8')).teams, [{ key: 'team-of-3.0.0', kind: 'business', group: null }]);

    // Only the new engine's shown file is written: an older one, changed by hand to something still green
    // (a reordering is not a difference), keeps its bytes.
    const kept = await attempt('kept', pointerTo('3.0.0'), { before: ({ shownDir }) => fs.appendFileSync(path.join(shownDir, 'shown-1.0.0.json'), '\n\n') });
    assert.ifError(kept.error);
    assert.ok(fs.readFileSync(path.join(kept.shownDir, 'shown-1.0.0.json'), 'utf8').endsWith('\n\n'), '--add-pin rewrote an older engine\'s shown file');

    // The pins do not grow: of the pins added this way, the new one and the one before it stay, older ones go
    // with their shown files; a pin written by hand (1.0.0, no rolling mark) is never removed.
    {
      const roll = (v) => ({ ...made[v], rolling: true });
      const h = await releaseHost({ ...files, 'latest.json': pointerTo('6.0.0') });
      try {
        const pinsFile = path.join(work, 'roll.json'), shownDir = path.join(work, 'roll-shown'), cache = path.join(work, 'cache');
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], roll('2.0.0'), roll('3.0.0')] };
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        const lines = await ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT });
        const now = JSON.parse(fs.readFileSync(pinsFile, 'utf8'));
        assert.deepEqual(now.engines.map((e) => [e.version, e.rolling === true]), [['1.0.0', false], ['3.0.0', true], ['6.0.0', true]]);
        assert.deepEqual(fs.readdirSync(shownDir).sort(), ['shown-1.0.0.json', 'shown-3.0.0.json', 'shown-6.0.0.json']);
        assert.ok(lines.some((l) => l.startsWith('2.0.0: no longer pinned')), lines.join('\n'));
        assert.ok((await ob.check({ text: TEXT, shownDir, cache, from: ob.pins(now) })).ok);
      } finally { h.close(); }
    }
    assert.equal(ob.ROLLING_KEPT, 2);
    // Round 7 of pinwatch-10418, deferred there. A setup with three pins added this way and production at 6.0.0.
    const rolling3 = async (name, during) => {
      const roll = (v) => ({ ...made[v], rolling: true });
      const h = await releaseHost({ ...files, 'latest.json': pointerTo('6.0.0') });
      try {
        const pinsFile = path.join(work, name + '.json'), shownDir = path.join(work, name + '-shown'), cache = path.join(work, 'cache');
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], roll('2.0.0'), roll('3.0.0')] };
        fs.writeFileSync(pinsFile, JSON.stringify(from));
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        let lines, error;
        try { lines = await during({ pinsFile, shownDir }, () => ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT })); } catch (e) { error = e; }
        return { lines, error, pinsFile, shownDir, from };
      } finally { h.close(); }
    };
    // (a) The shown file of a pin that went cannot be deleted. The pin IS added by then, so it is said, with what
    //     to do, and never thrown as "no pin added".
    {
      const realRm = fs.rmSync;
      const got = await rolling3('stray', async (at, run) => {
        fs.rmSync = (p, o) => { if (String(p).endsWith('shown-2.0.0.json')) throw new Error('EPERM: stand-in'); return realRm(p, o); };
        try { return await run(); } finally { fs.rmSync = realRm; }
      });
      assert.ifError(got.error);
      assert.deepEqual(JSON.parse(fs.readFileSync(got.pinsFile, 'utf8')).engines.map((e) => e.version), ['1.0.0', '3.0.0', '6.0.0']);
      assert.ok(fs.existsSync(path.join(got.shownDir, 'shown-2.0.0.json')), 'the stand-in refusal did not hold');
      const line = got.lines.find((l) => l.startsWith('2.0.0: no longer pinned'));
      assert.ok(line && line.includes('could NOT remove') && line.endsWith(', delete it by hand') && !/; removed /.test(line), String(line));
    }
    // (b) old-boards.json cannot be written: the shown file of the pin that WOULD have gone is still there, so the
    //     pins file that still names it has its listing (the deletions come after the pins file, never before).
    {
      const got = await rolling3('rmorder', async (at, run) => { fs.mkdirSync(at.pinsFile + '.new'); return run(); });
      assert.ok(got.error, 'a pins file that cannot be written was not an error');
      assert.equal(fs.readFileSync(got.pinsFile, 'utf8'), JSON.stringify(got.from));
      assert.deepEqual(fs.readdirSync(got.shownDir).sort(), ['shown-1.0.0.json', 'shown-2.0.0.json', 'shown-3.0.0.json']);
    }
    // (c) Versions compare as numbers in --add-pin too: 2.0.10 is newer than a 2.0.9 pin (as text it is not).
    {
      const h = await releaseHost({ ...files, 'latest.json': pointerTo('2.0.10') });
      try {
        const pinsFile = path.join(work, 'num.json'), shownDir = path.join(work, 'num-shown'), cache = path.join(work, 'cache');
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], made['2.0.9']] };
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        const lines = await ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT });
        assert.equal(lines[0], 'pinned 2.0.10 (kosmos-2.0.10-arm64.tar.gz)');
      } finally { h.close(); }
    }
    // With one pin added this way already there, or none, nothing goes.
    for (const [name, earlier, want] of [['roll1', ['3.0.0'], ['1.0.0', '2.0.0', '3.0.0', '6.0.0']], ['roll0', [], ['1.0.0', '2.0.0', '6.0.0']]]) {
      const h = await releaseHost({ ...files, 'latest.json': pointerTo('6.0.0') });
      try {
        const pinsFile = path.join(work, name + '.json'), shownDir = path.join(work, name + '-shown'), cache = path.join(work, 'cache');
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], made['2.0.0'], ...earlier.map((v) => ({ ...made[v], rolling: true }))] };
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        const lines = await ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT });
        assert.deepEqual(JSON.parse(fs.readFileSync(pinsFile, 'utf8')).engines.map((e) => e.version), want, name);
        assert.deepEqual(fs.readdirSync(shownDir).sort(), want.map((v) => 'shown-' + v + '.json'), name);
        assert.ok(!lines.some((l) => l.includes('no longer pinned')), lines.join('\n'));
      } finally { h.close(); }
    }

    // Already pinned: nothing to add, nothing written.
    const again = await attempt('again', pointerTo('3.0.0'), { pinned: ['3.0.0'] });
    assert.deepEqual(again.lines, ['3.0.0 is already pinned; nothing to add']);
    assert.ok(again.untouched);

    const refused = [
      ['a rollback: production older than the newest pin', await attempt('rollback', pointerTo('1.0.0').replace('1.0.0', '1.5.0')), /production serves 1\.5\.0, which is not newer than the newest pin 2\.0\.0/],
      ['the pointer names other bytes', await attempt('badsha', pointerTo('3.0.0', { sha256: 'c'.repeat(64) })), /the download's sha256 is .* the pin says c{64}/],
      ['the new engine cannot be asked', await attempt('cannotrun', pointerTo('4.0.0')), /the released engine could not be run/],
      ['the new engine lists a team it cannot make', await attempt('cannotmake', pointerTo('5.0.0')), /5\.0\.0 lists a team it could not make/],
      ['the check is red before any pin is added', await attempt('redfirst', pointerTo('3.0.0'), { before: ({ shownDir }) => {
        const f = path.join(shownDir, 'shown-1.0.0.json'); const j = JSON.parse(fs.readFileSync(f, 'utf8')); j.teams = []; fs.writeFileSync(f, JSON.stringify(j));
      } }), /the check is red for the engines already pinned/],
    ];
    // old-boards.json cannot be written (a folder sits where its new bytes go): the shown file is taken back.
    const blocked = await attempt('blocked', pointerTo('3.0.0'), { before: () => fs.mkdirSync(path.join(work, 'blocked.json.new')) });
    assert.ok(blocked.error && blocked.untouched, 'a failed write of old-boards.json left something behind: ' + String(blocked.error));
    assert.match(String(blocked.error.code || blocked.error.message), /EISDIR/, 'the write\'s own error is the one reported');
    // The same, with a shown file for that version already there: it gets its earlier bytes back, not deleted.
    const restored = await attempt('restored', pointerTo('3.0.0'), { before: ({ shownDir }) => {
      fs.mkdirSync(path.join(work, 'restored.json.new'));
      fs.writeFileSync(path.join(shownDir, 'shown-3.0.0.json'), 'EARLIER BYTES');
    } });
    assert.ok(restored.error && restored.untouched, 'an earlier shown file was not put back: ' + String(restored.error));
    // The shown file cannot be written: old-boards.json must not have been written before it.
    const order = await attempt('order', pointerTo('3.0.0'), { before: ({ shownDir }) => fs.mkdirSync(path.join(shownDir, 'shown-3.0.0.json.new')) });
    assert.ok(order.error, 'a shown file that cannot be written was not an error');
    assert.equal(fs.readFileSync(order.pinsFile, 'utf8'), JSON.stringify(order.from), 'old-boards.json was written before the shown file');
    // A release recorded as not askable, once pinned, leaves that list.
    {
      const h = await releaseHost({ ...files, 'latest.json': pointerTo('3.0.0') });
      try {
        const pinsFile = path.join(work, 'na.json'), shownDir = path.join(work, 'na-shown'), cache = path.join(work, 'cache');
        // 2.5.0: a release that never could be asked and that production has since moved past. It goes too.
        const from = { about: 'x', base: h.base, engines: [made['1.0.0'], made['2.0.0']], notAsked: [{ version: '2.5.0', why: 'a release production has since moved past' }, { version: '3.0.0', why: 'a reason of more than twenty characters' }, { version: '9.0.0', why: 'another reason of more than twenty characters' }] };
        await ob.check({ text: TEXT, write: true, shownDir, cache, from });
        await ob.addPin({ from, file: pinsFile, shownDir, cache, text: TEXT });
        assert.deepEqual(JSON.parse(fs.readFileSync(pinsFile, 'utf8')).notAsked.map((n) => n.version), ['9.0.0']);
        // The last entry gone, the key goes with it.
        const pins2 = path.join(work, 'na2.json'), shown2 = path.join(work, 'na2-shown');
        const only = { ...from, notAsked: [from.notAsked[0], from.notAsked[1]] };
        await ob.check({ text: TEXT, write: true, shownDir: shown2, cache, from: only });
        await ob.addPin({ from: only, file: pins2, shownDir: shown2, cache, text: TEXT });
        assert.equal('notAsked' in JSON.parse(fs.readFileSync(pins2, 'utf8')), false);
      } finally { h.close(); }
    }
    for (const [name, got, want] of refused) {
      assert.ok(got.error, name + ': it was not refused: ' + JSON.stringify(got.lines));
      assert.match(String(got.error.message), want, name);
      assert.ok(got.untouched, name + ': something was written');
    }
  } finally { fs.rmSync(work, { recursive: true, force: true }); }
});

test('the --pins command: exit 1 only for red, an annotation in Actions, and a warning for anything it could not read', async () => {
  const pointer = { version: '0.8.52', artifact: 'kosmos-0.8.52-arm64.tar.gz', sha256: 'a'.repeat(64), manifest: 'm.json' };
  const built = (days) => JSON.stringify({ version: '0.8.52', sha256: 'a'.repeat(64), built: { at: new Date(NOW - days * DAY).toISOString() } });
  const run = async (files, { actions = true, load } = {}) => {
    const h = await releaseHost(files);
    try {
      let said = '';
      const code = await ob.pinsCommand({ load: load || (() => ({ base: h.base, engines: P2.engines })), now: NOW, out: (t) => { said += t; }, actions });
      return { code, said };
    } finally { h.close(); }
  };
  const red = await run({ 'latest.json': JSON.stringify(pointer), 'm.json': built(5) });
  assert.equal(red.code, 1);
  assert.match(red.said, /^::error title=old-board pins::Production serves 0\.8\.52 .*node tools\/old-board\.js --add-pin.*\n/);
  assert.equal(red.said.split('\n')[0].includes('\r'), false);
  const warn = await run({ 'latest.json': JSON.stringify(pointer), 'm.json': built(1) });
  assert.equal(warn.code, 0);
  assert.match(warn.said, /^::warning title=old-board pins::Production serves 0\.8\.52 /);
  const unread = await run({});
  assert.equal(unread.code, 0);
  assert.match(unread.said, /^::warning title=old-board pins::old-board pins NOT CHECKED: /);
  const current = await run({ 'latest.json': JSON.stringify({ ...pointer, version: '0.8.51' }) });
  assert.deepEqual(current, { code: 0, said: 'old-board pins are current: production serves 0.8.51, the newest pin is 0.8.51\n' });
  // Outside Actions: the same verdict and exit code, no annotation line.
  const plain = await run({ 'latest.json': JSON.stringify(pointer), 'm.json': built(5) }, { actions: false });
  assert.equal(plain.code, 1);
  assert.ok(!plain.said.includes('::error') && plain.said.startsWith('Production serves 0.8.52'), plain.said);
  // old-boards.json itself unreadable: a warning, exit 0, never a throw.
  const broken = await run({}, { load: () => { throw new Error('old-boards.json names one version twice'); } });
  assert.equal(broken.code, 0);
  assert.match(broken.said, /old-board pins NOT CHECKED: old-boards\.json names one version twice/);
  // Left to itself the command reads GITHUB_ACTIONS: the annotation is the only signal in the warning days.
  {
    const h = await releaseHost({ 'latest.json': JSON.stringify(pointer), 'm.json': built(1) });
    try {
      const was = process.env.GITHUB_ACTIONS;
      try {
        for (const [set, want] of [['true', true], [undefined, false]]) {
          if (set === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = set;
          let said = '';
          await ob.pinsCommand({ load: () => ({ base: h.base, engines: P2.engines }), now: NOW, out: (t) => { said += t; } });
          assert.equal(said.startsWith('::warning '), want, String(set));
        }
      } finally { if (was === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = was; }
    } finally { h.close(); }
  }
  // Text quoted into the log stays on one line, and a percent sign is escaped in the annotation only.
  const odd = await run({}, { load: () => { throw new Error('100% wrong\r\n::error::a line of its own'); } });
  assert.equal(odd.code, 0);
  assert.deepEqual(odd.said.split('\n'), ['::warning title=old-board pins::old-board pins NOT CHECKED: 100%25 wrong ::error::a line of its own', 'old-board pins NOT CHECKED: 100% wrong ::error::a line of its own', '']);
  // The command line hands that code to the process, and the test workflow runs it last, also after a failed
  // step; the publish workflow does not run it. Read from the files: a spawned --pins would read the live pointer.
  const read = (...f) => fs.readFileSync(path.join(__dirname, '..', ...f), 'utf8');
  assert.match(read('tools', 'old-board.js'), /\nif \(require\.main === module && process\.argv\.length === 3 && process\.argv\[2\] === '--pins'\) \{\s*(\/\/[^\n]*\n\s*)*pinsCommand\(\)\.then\(\(code\) => \{\s*process\.exitCode = code;\s*\}, \(\) => \{\}\);/);
  // A refused --add-pin exits 1.
  assert.match(read('tools', 'old-board.js'), /process\.argv\[2\] === '--add-pin'\) \{\s*addPin\(\)\.then\([^\n]*\n\s*\(e\) => \{ process\.stderr\.write\('no pin added: '[^\n]*process\.exitCode = 1; \}\);/);
  assert.match(read('.github', 'workflows', 'test.yml'), /\n      - if: \$\{\{ !cancelled\(\) \}\}\r?\n        run: node tools\/old-board\.js --pins\s*$/);   // the job's LAST step
  assert.equal(read('.github', 'workflows', 'publish.yml').includes('--pins'), false);
  // --pins takes no other argument (no network is touched to say so).
  const { spawnSync } = require('node:child_process');
  assert.equal(spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'old-board.js'), '--pins', '--write'], { encoding: 'utf8', timeout: 60000 }).status, 2);
});

test('the release host must be https; only this computer, by address and port, may be plain http (the tests\' stand-in host)', () => {
  const real = ob.pins();
  for (const base of ['http://installkosmos.com/dist', 'http://127.0.0.1', 'http://127.0.0.1:80/dist', 'http://127.1.2.3:80', 'http://127.0.0.1:80.example.com', 'http://localhost:80', 'ftp://127.0.0.1:80'])
    assert.throws(() => ob.pins({ ...real, base }), /base must be an https address/, base);
  assert.doesNotThrow(() => ob.pins({ ...real, base: 'http://127.0.0.1:8123' }));
  // rolling is true or absent, and the pins written by hand carry no such mark.
  assert.ok(real.engines.filter((e) => ['0.7.16', '0.8.51'].includes(e.version)).every((e) => e.rolling === undefined));
  assert.throws(() => ob.pins({ ...real, engines: [real.engines[0], { ...real.engines[1], rolling: 'yes' }] }), /rolling is either true or absent/);
  // notAsked: a list of { version, why }, the why a real sentence, and never a version that is pinned.
  const why = 'its engine cannot be driven by the runner';
  assert.doesNotThrow(() => ob.pins({ ...real, notAsked: [{ version: '9.9.9', why }] }));
  // Compared as numbers: 0.8.100 is newer than the 0.8.51 pin, though as text it sorts before it.
  assert.doesNotThrow(() => ob.pins({ ...real, engines: real.engines.filter((e) => ['0.7.16', '0.8.51'].includes(e.version)), notAsked: [{ version: '0.8.100', why }] }));
  const newestPin = real.engines.map((e) => e.version).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).pop();
  for (const notAsked of [{}, [{ version: '9.9.9' }], [{ version: '9.9.9', why: 'short' }], [{ version: 'next', why }], [{ version: ['9.9.9'], why }],
    [{ version: '9.9.9', why: why + '\n::error::x' }], [{ version: '9.9.9', why }, { version: '9.9.9', why }],
    // Pinned, between the pins, or older than all of them: none can be what the watch is red about.
    [{ version: newestPin, why }], [{ version: real.engines[0].version, why }], [{ version: '0.8.0', why }], [{ version: '0.1.0', why }]])
    assert.throws(() => ob.pins({ ...real, notAsked }), /notAsked/, JSON.stringify(notAsked));
});

test('the pins name two different released versions, oldest first', () => {
  const v = PINS.engines.map((e) => e.version.split('.').map(Number));
  const less = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  assert.ok(less(v[0], v[v.length - 1]) < 0, 'the first pin is not older than the last');
});
