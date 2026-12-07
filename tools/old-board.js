'use strict';
/**
 * kosmos#10418: what a RELEASED board shows for the catalogue this repository builds.
 *
 * The catalogue's other checks read the JSON themselves. This one asks released board engines, by running their own
 * code: each engine pinned in old-boards.json is downloaded from the published release, verified by its sha256, and
 * given the built catalogue signed with a throwaway key (tools/old-board-run.js).
 *
 * It is red only on what a released board would show differently IN KIND:
 *   1. the engine refuses the built file at all;
 *   2. a key appears in, or disappears from, what it lists (teams, roles, headings), or moves to another heading
 *      (for a team, also from business to personal or back);
 *   3. it lists a team it could not make (never declarable: such a team is always red).
 * A reworded role, a new portrait, a changed member, a reordering: green, with nothing to run. So old-board/
 * shown-<version>.json holds only keys and their headings, sorted, and it changes rarely enough to be read: a pull
 * request that means to change what released boards list edits it (--write), and that edit is the declaration.
 * "Headings" are the role headings the engine reports; a team's heading is held with the team.
 *
 *   node tools/old-board.js            check; exit 1 with every difference
 *   node tools/old-board.js --write    rewrite old-board/shown-*.json from this build (then review the diff)
 *   node tools/old-board.js --tree <version> <artifact> <sha256>    the tree hash for a new pin
 *
 * A check that could not run an engine fails. Nothing here passes by skipping.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawnSync } = require('node:child_process');

const REPO = path.join(__dirname, '..');
const PINS_FILE = path.join(REPO, 'old-boards.json');
const SHOWN_DIR = path.join(REPO, 'old-board');
const RUNNER = path.join(__dirname, 'old-board-run.js');

/** Why one pin is not usable, or null. `tree` is asked for unless the pin is only being measured (--tree). */
function pinProblem(e, { tree = true } = {}) {
  if (!e || !/^\d+\.\d+\.\d+$/.test(String(e.version)) || !/^[0-9a-f]{64}$/.test(String(e.sha256)) || !/^[A-Za-z0-9._-]+\.tar\.gz$/.test(String(e.artifact))
    || (tree && !/^[0-9a-f]{64}$/.test(String(e.tree)))) {
    return 'a pin needs a version, a .tar.gz artifact name, the archive\'s 64-hex sha256' + (tree ? ' and the 64-hex tree hash of its engine' : '') + ': ' + JSON.stringify(e);
  }
  return null;
}

/** The pins, checked: a careless edit that drops an engine, repeats one or loosens a hash is refused here. */
function pins(p = JSON.parse(fs.readFileSync(PINS_FILE, 'utf8'))) {
  if (!p || typeof p.base !== 'string' || !Array.isArray(p.engines) || p.engines.length < 2) throw new Error('old-boards.json must name a base and at least two engines');
  if (!/^https:\/\//.test(p.base)) throw new Error('old-boards.json: base must be an https address');
  if (new Set(p.engines.map((e) => e && e.version)).size !== p.engines.length) throw new Error('old-boards.json names one version twice');
  for (const e of p.engines) { const why = pinProblem(e); if (why) throw new Error('old-boards.json: ' + why); }
  return p;
}

function cacheDir() { return path.join(os.homedir(), '.cache', 'kosmos-catalogue-old-boards'); }

function sha256File(file) { return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'); }

/** Refuses bytes that are not the pinned release. */
function verify(file, sha, what) {
  const got = sha256File(file);
  if (got !== sha) throw new Error(`${what}: the download's sha256 is ${got}, the pin says ${sha}`);
}

/** One hash over every file under dir (names and bytes), so an engine changed after it was verified is seen. */
function treeHash(dir) {
  const h = crypto.createHash('sha256');
  const walk = (d, rel) => {
    for (const n of fs.readdirSync(d).sort()) {
      const full = path.join(d, n), r = rel ? rel + '/' + n : n;
      const st = fs.lstatSync(full);
      if (st.isDirectory()) walk(full, r);
      else if (st.isFile()) { h.update(r + '\0' + st.size + '\0'); h.update(fs.readFileSync(full)); }
      else throw new Error('the engine holds something that is not a file or folder: ' + r);
    }
  };
  walk(dir, '');
  return h.digest('hex');
}

/** True when the cached copy is this pin's engine, file for file. The hash it must have is the one in
 *  old-boards.json, read from the repository and not from the cache, and it is taken again on every use: whatever
 *  can write the cache folder (another process, a restored CI cache) cannot make other code pass as the engine. */
function cachedIsGood(home, pin) {
  try { return treeHash(path.join(home, 'app')) === pin.tree; } catch { return false; }
}

const FETCH_TRIES = 3;
const FETCH_TIMEOUT_MS = 180000;
const FETCH_PAUSE_MS = 2000;

/** The archive's bytes, tried a few times with a pause between: one slow or busy answer from the host must not turn
 *  an unrelated change red. A plain "not there" (a 4xx other than 408 and 429) is not asked again. */
async function download(url, { tries = FETCH_TRIES, timeoutMs = FETCH_TIMEOUT_MS, pauseMs = FETCH_PAUSE_MS } = {}) {
  let last = '';
  for (let i = 0; i < tries; i++) {
    if (i > 0) await new Promise((r) => setTimeout(r, pauseMs * i));
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      last = 'answered ' + res.status;
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) break;
    } catch (e) { last = String(e && e.message || e); }
  }
  throw new Error(`${url} ${last}`);
}

const STALE_FETCH_MS = 60 * 60 * 1000;

/** Downloads one pin's archive into tmp, verifies it BEFORE extracting, extracts only the engine and its version,
 *  and returns the hash of what was extracted (tmp/app). */
async function fetchInto(pin, base, tmp) {
  const archive = path.join(tmp, pin.artifact);
  try { fs.writeFileSync(archive, await download(base.replace(/\/+$/, '') + '/' + pin.artifact)); }
  catch (e) { throw new Error(`engine ${pin.version}: ${String(e && e.message || e)}`); }
  verify(archive, pin.sha256, 'engine ' + pin.version);
  // Only the engine's code and its version: nothing else in the release is run or kept.
  const tar = spawnSync('tar', ['-xzf', archive, '-C', tmp, 'app/engine', 'app/package.json'], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`engine ${pin.version}: tar failed: ${String(tar.stderr || tar.error).slice(0, 300)}`);
  fs.rmSync(archive, { force: true });
  const version = JSON.parse(fs.readFileSync(path.join(tmp, 'app', 'package.json'), 'utf8')).version;
  if (version !== pin.version) throw new Error(`engine ${pin.version}: the archive holds version ${version}`);
  return treeHash(path.join(tmp, 'app'));
}

/** The engine's app folder for one pin: from the cache when it holds this exact engine, else downloaded, the
 *  archive verified BEFORE anything is extracted, the extracted files verified too, and put in place by one rename
 *  (so two checks at once never see half an engine). */
async function ensureEngine(pin, base, dir = cacheDir()) {
  const home = path.join(dir, pin.version + '-' + pin.sha256.slice(0, 16));
  const app = path.join(home, 'app');
  if (cachedIsGood(home, pin)) return app;
  fs.mkdirSync(dir, { recursive: true });
  // A download a killed run left behind (60 MB each) is cleared once it is an hour old.
  for (const n of fs.readdirSync(dir)) {
    if (!n.startsWith('fetch-')) continue;
    try { if (Date.now() - fs.statSync(path.join(dir, n)).mtimeMs > STALE_FETCH_MS) fs.rmSync(path.join(dir, n), { recursive: true, force: true }); } catch { /* another run's */ }
  }
  // Inside the cache folder, so the rename below stays on one disk.
  const tmp = fs.mkdtempSync(path.join(dir, 'fetch-' + pin.version + '-'));
  try {
    const tree = await fetchInto(pin, base, tmp);
    if (tree !== pin.tree) throw new Error(`engine ${pin.version}: its extracted files hash to ${tree}, the pin's tree says ${pin.tree}`);
    // Put in place by rename. If a folder is already there it is either another run's good copy (keep it: that run
    // may be using it) or a bad one (replace it).
    try { fs.renameSync(tmp, home); } catch (e) {
      if (!cachedIsGood(home, pin)) { fs.rmSync(home, { recursive: true, force: true }); fs.renameSync(tmp, home); }
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  return app;
}

/** What the engine in `app` shows for these exact catalogue bytes. Throws when the engine could not be run. */
function shownBy(app, text) {
  const run = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-'));
  try {
    const file = path.join(run, 'catalogue.json');
    const data = path.join(run, 'data');
    fs.mkdirSync(data);
    fs.writeFileSync(file, text);
    // The engine gets none of this process's environment (no tokens): a path to find nothing with, and the run folder.
    const env = { PATH: '/usr/bin:/bin', HOME: data, USERPROFILE: data, TMPDIR: run, AGENT_WORKFORCE_DATA: data };
    const r = spawnSync(process.execPath, [RUNNER, app, file, data], { encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024, env });
    const line = String(r.stdout || '').trim().split('\n').pop() || '';
    let got = null;
    try { got = JSON.parse(line); } catch { /* reported below */ }
    if (!got || got.ran !== true) {
      throw new Error('the released engine could not be run: ' + (got && got.because ? got.because : String(r.stderr || r.error || 'no output').slice(0, 400)));
    }
    // A released board that refuses the whole catalogue shows its users nothing new at all: never a state to declare.
    if (got.ok !== true) throw new Error(`engine ${got.version} REFUSES this catalogue: ${got.because}`);
    if (got.version !== JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).version) throw new Error('the engine answered as another version');
    if (!Array.isArray(got.roles) || !Array.isArray(got.groups)) throw new Error(`engine ${got.version} has no way to list roles or headings: ${JSON.stringify([got.roles, got.groups]).slice(0, 200)}`);
    // Never part of what is declared: a team the engine lists and cannot make is red whatever the shown file says.
    const unmakeable = got.teams.filter((t) => t.cannot).map((t) => `team ${t.key} CANNOT BE MADE: ${t.cannot}`);
    const teams = got.teams.map(({ cannot, ...t }) => t);
    return { version: got.version, teams, roles: got.roles, groups: got.groups, unmakeable };
  } finally { fs.rmSync(run, { recursive: true, force: true }); }
}

/** The shown file's text: one key a line, sorted, so a pull request's diff of it is the list of what changed and a
 *  reordering in the catalogue changes nothing here. */
function format(shown) {
  const by = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  const lines = (list) => list.map((x) => '    ' + JSON.stringify(x)).join(',\n');
  return `{\n  "version": ${JSON.stringify(shown.version)},\n  "teams": [\n${lines(shown.teams.slice().sort(by))}\n  ],\n  "roles": [\n${lines(shown.roles.slice().sort(by))}\n  ],\n  "groups": [\n${lines(shown.groups.slice().sort())}\n  ]\n}\n`;
}

/** Every difference IN KIND between what was listed before and what is listed now, in words; [] when none.
 *  Order is never a difference, and nothing but a key and where it sits is looked at. */
function differences(before, now) {
  const out = [];
  const place = (x, what) => (what === 'team' ? `${x.kind}${x.group === null || x.group === undefined ? '' : ', under ' + JSON.stringify(x.group)}` : JSON.stringify(x.group));
  for (const [what, field] of [['team', 'teams'], ['role', 'roles']]) {
    const seen = new Set();
    for (const x of now[field]) { if (seen.has(x.key)) out.push(`${what} ${x.key} is listed TWICE`); seen.add(x.key); }
    const b = new Map(before[field].map((x) => [x.key, x])), n = new Map(now[field].map((x) => [x.key, x]));
    for (const [key, x] of n) {
      if (!b.has(key)) out.push(`${what} ${key} APPEARS (${place(x, what)})`);
      else if (place(b.get(key), what) !== place(x, what)) out.push(`${what} ${key} MOVES: was ${place(b.get(key), what)}, now ${place(x, what)}`);
    }
    for (const key of b.keys()) if (!n.has(key)) out.push(`${what} ${key} DISAPPEARS`);
  }
  const bg = new Set(before.groups), ng = new Set(now.groups);
  for (const g of ng) if (!bg.has(g)) out.push(`heading ${JSON.stringify(g)} APPEARS`);
  for (const g of bg) if (!ng.has(g)) out.push(`heading ${JSON.stringify(g)} DISAPPEARS`);
  return out;
}

function shownFile(version, dir = SHOWN_DIR) { return path.join(dir, `shown-${version}.json`); }

/** The catalogue this checkout builds, as the bytes a board would download. */
function builtText(root = REPO) {
  const { text, problems } = require(path.join(REPO, 'build.js')).build({ root, serial: Math.floor(Date.now() / 1000) });
  if (problems && problems.length) throw new Error('the catalogue does not build: ' + problems.join('; '));
  return text;
}

/** Runs the whole check. Returns { ok, report: [lines] }; throws when an engine could not be fetched or run. */
async function check({ text = builtText(), write = false, shownDir = SHOWN_DIR, cache = cacheDir(), from = pins() } = {}) {
  const p = from;
  // Every engine answers before anything is judged or written: one that cannot run stops the check, and --write
  // never leaves one shown file new and another old.
  const shown = [];
  for (const pin of p.engines) shown.push([pin, shownBy(await ensureEngine(pin, p.base, cache), text)]);
  const report = [];
  let ok = true, cannotMake = false, differs = false;
  if (write) {
    const bad = shown.flatMap(([pin, now]) => now.unmakeable.map((l) => `${pin.version}: ${l}`));
    if (bad.length) throw new Error('nothing written: ' + bad.join('; '));
    fs.mkdirSync(shownDir, { recursive: true });
    for (const [pin, now] of shown) {
      fs.writeFileSync(shownFile(pin.version, shownDir), format(now));
      report.push(`${pin.version}: wrote ${path.relative(REPO, shownFile(pin.version, shownDir))} (${now.teams.length} teams, ${now.roles.length} roles)`);
    }
    return { ok, report };
  }
  for (const [pin, now] of shown) {
    const file = shownFile(pin.version, shownDir);
    // Said first and whatever else is wrong with this engine's shown file, since --write would refuse over it.
    if (now.unmakeable.length) {
      ok = false; cannotMake = true;
      report.push(`A board on ${pin.version} lists a team it could not make:`);
      for (const d of now.unmakeable) report.push('  - ' + d);
    }
    if (!fs.existsSync(file)) { ok = false; report.push(`${pin.version}: ${path.relative(REPO, file)} is missing${now.unmakeable.length ? '' : '; run node tools/old-board.js --write and review it'}`); continue; }
    const before = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (before.version !== pin.version) { ok = false; report.push(`${pin.version}: ${path.relative(REPO, file)} says it is what ${before.version} showed`); continue; }
    const diffs = differences(before, now);
    if (diffs.length) {
      ok = false; differs = true;
      report.push(`A board on ${pin.version} would list something it does not list today:`);
      for (const d of diffs) report.push('  - ' + d);
    }
    if (!now.unmakeable.length && !diffs.length) report.push(`${pin.version}: lists what it listed (${now.teams.length} teams, ${now.roles.length} roles)`);
  }
  if (!ok) report.push('This is the old-board check (README, "What released boards show"): released copies of Kosmos were given this build.');
  if (cannotMake) report.push('A team a released board cannot make cannot be declared: fix the team (the reason is the engine\'s own).');
  if (differs) {
    report.push('If released boards are MEANT to list this, declare it: run node tools/old-board.js --write and commit old-board/ with the change.');
    report.push('If not, the change must stay out of what released boards read (see workflowTeams in the README).');
  }
  return { ok, report };
}

if (require.main === module && process.argv[2] === '--tree') {
  // For a new pin: node tools/old-board.js --tree <version> <artifact> <sha256 from the release's pointer>
  const [version, artifact, sha256] = process.argv.slice(3);
  const why = pinProblem({ version, artifact, sha256 }, { tree: false });
  if (why) { process.stderr.write('usage: node tools/old-board.js --tree <version> <artifact> <sha256>\n' + why + '\n'); process.exit(1); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-tree-'));
  fetchInto({ version, artifact, sha256 }, pins().base, tmp)
    .then((tree) => { process.stdout.write(tree + '\n'); }, (e) => { process.stderr.write(String(e && e.message || e) + '\n'); process.exitCode = 1; })
    .finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
} else if (require.main === module && process.argv.slice(2).some((a) => a !== '--write')) {
  // A mistyped flag must not quietly run something else.
  process.stderr.write('usage: node tools/old-board.js [--write] | --tree <version> <artifact> <sha256>\n');
  process.exit(2);
} else if (require.main === module) {
  check({ write: process.argv.includes('--write') }).then(({ ok, report }) => {
    process.stdout.write(report.join('\n') + '\n');
    process.exitCode = ok ? 0 : 1; // not process.exit: a long report into a pipe must be written whole
  }, (e) => {
    process.stderr.write('old-board check could not run: ' + String(e && e.message || e) + '\n');
    process.exit(1);
  });
}

module.exports = { pins, pinProblem, cacheDir, verify, treeHash, cachedIsGood, download, fetchInto, ensureEngine, shownBy, format, differences, shownFile, builtText, check };
