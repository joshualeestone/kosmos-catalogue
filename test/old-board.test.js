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
  // The declaration is the shown file: what --write would put there for this build compares equal.
  for (const pin of PINS.engines) {
    const now = ob.shownBy(await ob.ensureEngine(pin, PINS.base), text);
    const declared = JSON.parse(ob.format(now));
    assert.deepEqual(ob.differences(declared, now), []);
    assert.ok(declared.teams.some((t) => t.key === 'zz-undeclared'));
  }
});

test('a team that disappears, changes its members or loses a role is each named', () => {
  const before = { version: 'x', teams: [{ key: 'a', kind: 'business', group: null, count: 1, members: ['lead:r1'] }, { key: 'b', kind: 'business', group: null, count: 1, members: ['lead:r2'] }], roles: ['r1', 'r2'], groups: ['G'] };
  assert.deepEqual(ob.differences(before, JSON.parse(JSON.stringify(before))), []);
  const now = { version: 'x', teams: [{ key: 'a', kind: 'business', group: null, count: 2, members: ['lead:r1', 'two:r3'] }], roles: ['r1', 'r3'], groups: ['G', 'H'] };
  const d = ob.differences(before, now);
  assert.ok(d.some((l) => l.startsWith('team a CHANGES')) && d.includes('team b DISAPPEARS') && d.includes('role r3 APPEARS') && d.includes('role r2 DISAPPEARS'), d.join('\n'));
  assert.ok(d.some((l) => l.startsWith('the headings change')));
  const swapped = { ...before, teams: before.teams.slice().reverse() };
  assert.deepEqual(ob.differences(before, swapped), ['the teams are listed in a different order']);
  // An engine that starts refusing the whole catalogue is a difference, not an empty list.
  assert.equal(ob.differences(before, { version: 'x', refused: 'no' }).length, 1);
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

test('the pins name two different released versions, oldest first', () => {
  const v = PINS.engines.map((e) => e.version.split('.').map(Number));
  const less = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  assert.ok(less(v[0], v[v.length - 1]) < 0, 'the first pin is not older than the last');
});
