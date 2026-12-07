'use strict';
/**
 * kosmos#10418: what a RELEASED board shows for the catalogue this repository builds.
 *
 * The catalogue's other checks read the JSON themselves. This one asks released board engines, by running their own
 * code: each engine pinned in old-boards.json is downloaded from the published release, verified by its sha256, and
 * given the built catalogue signed with a throwaway key (tools/old-board-run.js). What it lists (the teams of
 * "Create a Team" with each one's members, the roles, the headings) is compared with old-board/shown-<version>.json.
 * Each team and role also carries a 12-hex mark of everything the engine holds for it after its own parsing (label,
 * blurb, purpose, each member's title, name, focus and portrait hash, the role's text), so a change of content is a
 * difference too. What it cannot see is named in the README: a part of the catalogue no pinned engine reads.
 *
 * Those files are what the same engines showed for the catalogue on main, which is the one last published. A team
 * or role that appears, disappears or changes shape for a released board is a difference, and a difference is red
 * until the pull request changes the shown file too. That edit is the declaration: a reviewer reads, in the diff,
 * exactly what released boards will newly show.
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

/** The pins, checked: a careless edit that drops an engine, repeats one or loosens a hash is refused here. */
function pins(p = JSON.parse(fs.readFileSync(PINS_FILE, 'utf8'))) {
  if (!p || typeof p.base !== 'string' || !Array.isArray(p.engines) || p.engines.length < 2) throw new Error('old-boards.json must name a base and at least two engines');
  if (!/^https:\/\//.test(p.base)) throw new Error('old-boards.json: base must be an https address');
  if (new Set(p.engines.map((e) => e && e.version)).size !== p.engines.length) throw new Error('old-boards.json names one version twice');
  for (const e of p.engines) {
    if (!e || !/^\d+\.\d+\.\d+$/.test(String(e.version)) || !/^[0-9a-f]{64}$/.test(String(e.sha256)) || !/^[0-9a-f]{64}$/.test(String(e.tree)) || !/^[A-Za-z0-9._-]+\.tar\.gz$/.test(String(e.artifact))) {
      throw new Error('old-boards.json: a pin needs a version, a .tar.gz artifact name, the archive\'s 64-hex sha256 and the 64-hex tree hash of its engine: ' + JSON.stringify(e));
    }
  }
  return p;
}

function cacheDir() { return process.env.OLD_BOARD_CACHE || path.join(os.homedir(), '.cache', 'kosmos-catalogue-old-boards'); }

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

/** The archive's bytes, tried a few times: one slow answer from the host must not turn an unrelated change red. */
async function download(url, { tries = FETCH_TRIES, timeoutMs = FETCH_TIMEOUT_MS } = {}) {
  let last = '';
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
      last = 'answered ' + res.status;
      if (res.status >= 400 && res.status < 500) break; // the host says it is not there: asking again changes nothing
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
    return { version: got.version, teams: got.teams, roles: got.roles, groups: got.groups };
  } finally { fs.rmSync(run, { recursive: true, force: true }); }
}

/** The shown file's text: one team a line, so a pull request's diff reads as a list of what changed. */
function format(shown) {
  const teams = shown.teams.map((t) => '    ' + JSON.stringify(t)).join(',\n');
  const roles = shown.roles.map((r) => '    ' + JSON.stringify(r)).join(',\n');
  const groups = shown.groups.map((g) => '    ' + JSON.stringify(g)).join(',\n');
  return `{\n  "version": ${JSON.stringify(shown.version)},\n  "teams": [\n${teams}\n  ],\n  "roles": [\n${roles}\n  ],\n  "groups": [\n${groups}\n  ]\n}\n`;
}

/** Every difference between what was shown before and what is shown now, in words; [] when none. */
function differences(before, now) {
  const out = [];
  const twice = (list, what) => { const seen = new Set(); for (const k of list) { if (seen.has(k)) out.push(`${what} ${k} is listed TWICE`); seen.add(k); } };
  twice(now.teams.map((t) => t.key), 'team');
  const byKey = (list) => new Map(list.map((t) => [t.key, t]));
  const b = byKey(before.teams), n = byKey(now.teams);
  for (const [key, t] of n) {
    if (!b.has(key)) { out.push(`team ${key} APPEARS (${t.kind}, ${Array.isArray(t.members) ? t.members.length + ' members' : t.members})`); continue; }
    const { text: wasText, ...was } = b.get(key);
    const { text: isText, ...is } = t;
    if (JSON.stringify(was) !== JSON.stringify(is)) out.push(`team ${key} CHANGES: was ${JSON.stringify(was)}, now ${JSON.stringify(is)}`);
    else if (wasText !== isText) out.push(`team ${key} holds different content (anything in its team file: wording, purpose, a member's title, name, focus or portrait)`);
  }
  for (const key of b.keys()) if (!n.has(key)) out.push(`team ${key} DISAPPEARS`);
  // The order of the teams both lists hold, so a reordering is named even beside other changes.
  const order = (list, other) => list.map((t) => t.key).filter((k) => other.has(k)).join(' ');
  if (order(before.teams, n) !== order(now.teams, b)) out.push('the teams are listed in a different order');
  // A role is "key mark": the mark is everything the engine holds for it.
  const roleMap = (list) => new Map(list.map((r) => { const i = String(r).indexOf(' '); return i < 0 ? [String(r), ''] : [String(r).slice(0, i), String(r).slice(i + 1)]; }));
  twice(now.roles.map((r) => String(r).split(' ')[0]), 'role');
  const br = roleMap(before.roles), nr = roleMap(now.roles);
  for (const [k, m] of nr) {
    if (!br.has(k)) out.push(`role ${k} APPEARS`);
    else if (br.get(k) !== m) out.push(`role ${k} holds different content (anything in its role: label, blurb, first action, caution, instructions)`);
  }
  for (const k of br.keys()) if (!nr.has(k)) out.push(`role ${k} DISAPPEARS`);
  const roleOrder = (m, other) => [...m.keys()].filter((k) => other.has(k)).join(' ');
  if (roleOrder(br, nr) !== roleOrder(nr, br)) out.push('the roles are listed in a different order');
  if (JSON.stringify(before.groups) !== JSON.stringify(now.groups)) out.push(`the headings change: was ${JSON.stringify(before.groups)}, now ${JSON.stringify(now.groups)}`);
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
  let ok = true;
  if (write) {
    fs.mkdirSync(shownDir, { recursive: true });
    for (const [pin, now] of shown) {
      fs.writeFileSync(shownFile(pin.version, shownDir), format(now));
      report.push(`${pin.version}: wrote ${path.relative(REPO, shownFile(pin.version, shownDir))} (${now.teams.length} teams, ${now.roles.length} roles)`);
    }
    return { ok, report };
  }
  for (const [pin, now] of shown) {
    const file = shownFile(pin.version, shownDir);
    if (!fs.existsSync(file)) { ok = false; report.push(`${pin.version}: ${path.relative(REPO, file)} is missing; run node tools/old-board.js --write and review it`); continue; }
    const before = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (before.version !== pin.version) { ok = false; report.push(`${pin.version}: ${path.relative(REPO, file)} says it is what ${before.version} showed`); continue; }
    const diffs = differences(before, now);
    if (diffs.length) {
      ok = false;
      report.push(`A board on ${pin.version} would show something it does not show today:`);
      for (const d of diffs) report.push('  - ' + d);
    } else {
      report.push(`${pin.version}: shows what it showed (${now.teams.length} teams, ${now.roles.length} roles)`);
    }
  }
  if (!ok) {
    report.push('This is the old-board check (README, "What released boards show"): released copies of Kosmos were given this build.');
    report.push('If released boards are MEANT to get this, declare it: run node tools/old-board.js --write and commit old-board/ with the change.');
    report.push('If not, the change must stay out of what released boards read (see workflowTeams in the README).');
  }
  return { ok, report };
}

if (require.main === module && process.argv[2] === '--tree') {
  // For a new pin: node tools/old-board.js --tree <version> <artifact> <sha256 from the release's pointer>
  const [version, artifact, sha256] = process.argv.slice(3);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-tree-'));
  fetchInto({ version, artifact, sha256 }, JSON.parse(fs.readFileSync(PINS_FILE, 'utf8')).base, tmp)
    .then((tree) => { process.stdout.write(tree + '\n'); }, (e) => { process.stderr.write(String(e && e.message || e) + '\n'); process.exitCode = 1; })
    .finally(() => fs.rmSync(tmp, { recursive: true, force: true }));
} else if (require.main === module) {
  check({ write: process.argv.includes('--write') }).then(({ ok, report }) => {
    process.stdout.write(report.join('\n') + '\n');
    process.exit(ok ? 0 : 1);
  }, (e) => {
    process.stderr.write('old-board check could not run: ' + String(e && e.message || e) + '\n');
    process.exit(1);
  });
}

module.exports = { pins, cacheDir, verify, treeHash, cachedIsGood, download, fetchInto, ensureEngine, shownBy, format, differences, shownFile, builtText, check };
