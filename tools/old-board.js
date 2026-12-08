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
 *   node tools/old-board.js --tree <version> <artifact> <sha256>    the tree hash of any release (--add-pin is how a pin is added)
 *   node tools/old-board.js --pins     is production newer than the newest pin? (a warning for 3 days, then red)
 *   node tools/old-board.js --add-pin  pin the release production serves now, and write its shown file (only its)
 *
 * A check that could not run an engine fails. Nothing here passes by skipping; only the --pins watch, which asks
 * no engine, warns when it cannot read what production serves.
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
  // https, or this computer itself (the tests serve stand-in releases from a local port).
  if (!/^https:\/\//.test(p.base) && !/^http:\/\/127\.0\.0\.1:\d+$/.test(p.base)) throw new Error('old-boards.json: base must be an https address');
  if (new Set(p.engines.map((e) => e && e.version)).size !== p.engines.length) throw new Error('old-boards.json names one version twice');
  for (const e of p.engines) { const why = pinProblem(e); if (why) throw new Error('old-boards.json: ' + why); }
  for (const e of p.engines) if (e.rolling !== undefined && e.rolling !== true) throw new Error(`old-boards.json: ${e.version}: rolling is either true or absent`);
  // notAsked: releases this check is KNOWN not to be able to ask yet, each with its reason. See pinVerdict.
  if (p.notAsked !== undefined) {
    if (!Array.isArray(p.notAsked)) throw new Error('old-boards.json: notAsked must be a list');
    const top = p.engines.map((e) => e.version).reduce((a, b) => (newer(b, a) ? b : a));
    for (const n of p.notAsked) {
      // One line of plain text: it is printed into the run's log, where a line break could start a command.
      if (!n || typeof n.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(n.version) || typeof n.why !== 'string' || n.why.trim().length < 20 || /[\u0000-\u001f\u007f]/.test(n.why)) throw new Error('old-boards.json: each notAsked entry needs a version and a one-line why of at least 20 characters');
      // Only a release newer than every pin can be the one the watch is red about; anything else is a dead entry.
      if (!newer(n.version, top)) throw new Error(`old-boards.json: notAsked names ${n.version}, which is not newer than the newest pin ${top}`);
    }
    if (new Set(p.notAsked.map((n) => n.version)).size !== p.notAsked.length) throw new Error('old-boards.json: notAsked names one version twice');
  }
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

/* ---- kosmos#10418, follow-up: the check notices by itself when production has moved past its newest pin ---- */

const POINTER = 'latest.json';
const GRACE_DAYS = 3;
const ADD_PIN = 'node tools/old-board.js --add-pin';
const ROLLING_KEPT = 2;   // pins added by --add-pin that are kept: production, and the release before it

function versionKey(v) { return String(v).split('.').map(Number); }
function newer(a, b) { const x = versionKey(a), y = versionKey(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; }

/** A small JSON document, read WHOLE and parsed, or a thrown reason. Never a status code taken for content. */
async function readJson(url, what) {
  let bytes;
  try { bytes = await download(url, { timeoutMs: 30000 }); } catch (e) { throw new Error(`${what}: ${String(e && e.message || e)}`); }
  try { return JSON.parse(bytes.toString('utf8')); } catch { throw new Error(`${what}: ${url} did not answer with JSON (${bytes.length} bytes)`); }
}

/** What production serves now: { version, artifact, sha256, builtAt }. builtAt (ms) comes from the release's own
 *  manifest, the only date a release carries; null when the manifest cannot be read or does not match the pointer. */
async function production(base) {
  const root = base.replace(/\/+$/, '') + '/';
  const p = await readJson(root + POINTER, 'the production pointer');
  const why = pinProblem({ version: p && p.version, artifact: p && p.artifact, sha256: p && p.sha256 }, { tree: false });
  if (why) throw new Error('the production pointer is not one this check can read: ' + why);
  let builtAt = null, noDate = 'the pointer names no manifest';
  if (typeof p.manifest === 'string' && /^[A-Za-z0-9._-]+\.json$/.test(p.manifest)) {
    try {
      const m = await readJson(root + p.manifest, 'the release manifest');
      // A full UTC instant only: Date.parse alone reads "2026" or "12" as a date, and a time with no zone as local.
      const said = m && m.built && m.built.at;
      const at = typeof said === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(said) ? Date.parse(said) : NaN;
      if (!m || m.version !== p.version || m.sha256 !== p.sha256) noDate = `${p.manifest} is not the manifest of the release the pointer names`;
      else if (!Number.isFinite(at)) noDate = `${p.manifest} gives no build time this check can read (built.at)`;
      else builtAt = at;
    } catch (e) { noDate = String(e && e.message || e); /* the date stays unknown: a warning, never a red */ }
  }
  return { version: p.version, artifact: p.artifact, sha256: p.sha256, builtAt, noDate: builtAt === null ? noDate : null };
}

/** The verdict on the pins, as { level: 'ok' | 'warning' | 'red', lines }. Pure: prod is production()'s answer, or
 *  { unreadable: reason }.
 *  - production not newer than the newest pin: ok.
 *  - newer, and built less than GRACE_DAYS ago, or with no date this check can trust: a warning with the command.
 *  - newer for longer than that: red, with the command.
 *  - newer, and recorded under notAsked in old-boards.json: a warning with no clock, which says boards on that
 *    release are not covered.
 *  - the pointer could not be read: a warning that says the pins were NOT checked. Never ok, never red. */
function pinVerdict(p, prod, now = Date.now()) {
  const newest = p.engines.map((e) => e.version).reduce((a, b) => (newer(b, a) ? b : a));
  if (prod.unreadable) return { level: 'warning', lines: [`old-board pins NOT CHECKED: ${prod.unreadable}`, `The newest pin is ${newest}; whether production has moved past it is unknown.`] };
  if (!newer(prod.version, newest)) return { level: 'ok', lines: [`old-board pins are current: production serves ${prod.version}, the newest pin is ${newest}`] };
  const says = `Production serves ${prod.version} and the newest pinned engine is ${newest}, so the boards most people run are not asked.`;
  const fix = `Add the pin with one command, ON MAIN and in a pull request of its own, then commit old-boards.json and old-board/: ${ADD_PIN}`;
  const mine = 'If main already has that pin, bring main into your branch: a re-run alone reads the same old files.';
  // The way out when the command itself fails: a reviewed entry in old-boards.json. Without it the red could not
  // be cleared by any pull request, the one that repairs the check included.
  const known = (p.notAsked || []).find((n) => n.version === prod.version);
  if (known) return { level: 'warning', lines: [says, `old-boards.json records that ${prod.version} cannot be asked yet: ${known.why}`, 'Until the check can ask it, released boards on that version are NOT covered.', `Once it can, pin it and this entry goes: ${ADD_PIN}`] };
  const stuck = `If that command fails, ${prod.version} cannot be asked as it is: the check needs a change, not a pin. Add { "version": "${prod.version}", "why": "..." } under notAsked in old-boards.json (README), which makes this a warning while the check is changed.`;
  // No date, or one in the future: nothing to count from, so it stays a warning, and it says why there is none.
  if (!Number.isFinite(prod.builtAt) || prod.builtAt > now) return { level: 'warning', lines: [says, `When that release was built could not be read (${Number.isFinite(prod.builtAt) ? 'its build time is in the future' : (prod.noDate || 'no date')}), so this stays a warning and never turns red by itself.`, fix] };
  const days = (now - prod.builtAt) / 86400000;
  const redAt = new Date(prod.builtAt + GRACE_DAYS * 86400000).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const age = `${prod.version} was built ${days < 1 ? 'less than a day' : Math.floor(days) + (Math.floor(days) === 1 ? ' day' : ' days')} ago`;
  if (days < GRACE_DAYS) return { level: 'warning', lines: [says, `${age}; this turns red ${GRACE_DAYS} days after its build, at ${redAt}.`, fix] };
  return { level: 'red', lines: [says, `${age}, past the ${GRACE_DAYS} days allowed.`, fix, mine, stuck] };
}

/** Reads production and gives the verdict; a pointer that cannot be read is a warning, never a throw. */
async function pinCheck({ from = pins(), now = Date.now() } = {}) {
  let prod;
  try { prod = await production(from.base); } catch (e) { prod = { unreadable: String(e && e.message || e) }; }
  return pinVerdict(from, prod, now);
}

/** Pins the release production serves now, and writes THAT engine's shown file and no other.
 *  In order, and each step refuses before anything in the repository is written (the engine cache may gain the
 *  new release, verified, before step 4 can refuse):
 *  1. production must be newer than the newest pin (a rollback is never pinned);
 *  2. the check must be green for the pins already there. That is all it can know about the checkout: a change
 *     that only the NEW release would list is not seen, which is why the command is run on main;
 *  3. the release is downloaded, verified against the pointer's sha256, and its tree hash measured;
 *  4. the new engine must list this build and be able to make every team it lists.
 *  Then the shown file, then old-boards.json; if that last write fails the shown file is taken back.
 *  The pins do not grow without end: a pin this command adds is marked rolling, and it keeps the new one and the
 *  newest one added this way before it (as a rule the release boards are still leaving). Older rolling pins go, with their
 *  shown files. A pin written by hand (no rolling mark: the oldest askable release, the last before the
 *  marketplace) is never removed.
 *  What it trusts is the served pointer, as every installed board's updater does. The release's code is run here
 *  the way the check runs any pinned engine: in a scratch folder, with none of this account's environment. */
async function addPin({ from = pins(), file = PINS_FILE, shownDir = SHOWN_DIR, text, cache = cacheDir() } = {}) {
  const prod = await production(from.base);
  if (from.engines.some((e) => e.version === prod.version)) return [`${prod.version} is already pinned; nothing to add`];
  const newest = from.engines.map((e) => e.version).reduce((a, b) => (newer(b, a) ? b : a));
  if (!newer(prod.version, newest)) throw new Error(`production serves ${prod.version}, which is not newer than the newest pin ${newest}`);
  if (text === undefined) text = builtText();   // after the refusals above, so they are what a person reads first
  const before = await check({ text, shownDir, cache, from });
  if (!before.ok) throw new Error('the check is red for the engines already pinned; fix or declare that first (run it on main):\n' + before.report.join('\n'));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'old-board-pin-'));
  let tree;
  try { tree = await fetchInto(prod, from.base, tmp); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const pin = { version: prod.version, artifact: prod.artifact, sha256: prod.sha256, tree, rolling: true, why: `production served it when it was pinned (${new Date().toISOString().slice(0, 10)})` };
  // Of the rolling pins already there, the newest stays (the release before this one); the rest go.
  const rolled = from.engines.filter((e) => e.rolling === true).sort((a, b) => (newer(a.version, b.version) ? -1 : 1));
  const gone = rolled.slice(ROLLING_KEPT - 1);
  const dropped = (from.notAsked || []).filter((n) => !newer(n.version, pin.version));
  // Only what is newer than the new pin stays in notAsked: the pinned release itself can now be asked, and an
  // older entry (production moved past a release that never could be) would be refused by pins() as dead.
  const notAsked = (from.notAsked || []).filter((n) => newer(n.version, pin.version));
  const { notAsked: _was, ...rest } = from;
  const next = pins({ ...rest, engines: [...from.engines.filter((e) => !gone.includes(e)), pin], ...(notAsked.length ? { notAsked } : {}) });
  const now = shownBy(await ensureEngine(pin, from.base, cache), text);
  if (now.unmakeable.length) throw new Error(`${pin.version} lists a team it could not make: ` + now.unmakeable.join('; '));
  const shown = shownFile(pin.version, shownDir);
  fs.mkdirSync(shownDir, { recursive: true });
  // Each file is written beside itself and renamed into place, so neither is ever left cut short; if the pins
  // file cannot be written, the shown file goes back to what it was (gone, or its earlier bytes).
  const put = (f, bytes) => { const t = f + '.new'; try { fs.writeFileSync(t, bytes); fs.renameSync(t, f); } catch (e) { try { fs.rmSync(t, { force: true }); } catch { /* the first error is the one to read */ } throw e; } };
  const had = fs.existsSync(shown) ? fs.readFileSync(shown) : null;
  put(shown, format(now));
  try { put(file, JSON.stringify(next, null, 2) + '\n'); }
  catch (e) { if (had === null) fs.rmSync(shown, { force: true }); else fs.writeFileSync(shown, had); throw e; }
  // Last, and only once the pins file no longer names them: the shown files of the pins that went.
  // The pin IS added by now, so a file that will not go is said, never thrown as "no pin added".
  const stray = [];
  for (const e of gone) { try { fs.rmSync(shownFile(e.version, shownDir), { force: true }); } catch { stray.push(e.version); } }
  return [`pinned ${pin.version} (${pin.artifact})`,
    `${pin.version}: wrote ${path.relative(REPO, shown)} (${now.teams.length} teams, ${now.roles.length} roles)`,
    ...gone.map((e) => `${e.version}: no longer pinned (the two newest pins added this way are kept); ${stray.includes(e.version) ? 'could NOT remove' : 'removed'} ${path.relative(REPO, shownFile(e.version, shownDir))}${stray.includes(e.version) ? ', delete it by hand' : ''}`),
    ...dropped.map((n) => `${n.version}: taken out of notAsked${n.version === pin.version ? '' : ' (production moved past it; it was never asked)'}`),
    'Commit old-boards.json and old-board/. Read the new file in review: it is what that release lists today.'];
}

/** The --pins command: prints the verdict and returns the exit code, 1 only for red. Whatever goes wrong in
 *  reading (the pointer, or old-boards.json itself) is a warning that says the pins were not checked.
 *  In GitHub Actions a warning or a red is also an annotation on the run, seen without opening the log. */
async function pinsCommand({ load = pins, now = Date.now(), out = (t) => process.stdout.write(t), actions = Boolean(process.env.GITHUB_ACTIONS) } = {}) {
  let v;
  try { v = await pinCheck({ from: load(), now }); }
  catch (e) { v = { level: 'warning', lines: ['old-board pins NOT CHECKED: ' + String(e && e.message || e)] }; }
  // Each line is one line: a reason quoted from elsewhere must not be able to start a line of its own in the log.
  const lines = v.lines.map((l) => String(l).replace(/[\r\n]+/g, ' '));
  if (actions && v.level !== 'ok') out(`::${v.level === 'red' ? 'error' : 'warning'} title=old-board pins::${lines.join(' ').replace(/%/g, '%25')}\n`);
  out(lines.join('\n') + '\n');
  return v.level === 'red' ? 1 : 0;
}

if (require.main === module && process.argv.length === 3 && process.argv[2] === '--pins') {
  // A throw while printing is not a stale pin and sets no exit code. (A pipe closed under the write still ends
  // the process by itself; the workflow step writes to the run's log, where that does not happen.)
  pinsCommand().then((code) => { process.exitCode = code; }, () => {});
} else if (require.main === module && process.argv.length === 3 && process.argv[2] === '--add-pin') {
  addPin().then((lines) => { process.stdout.write(lines.join('\n') + '\n'); },
    (e) => { process.stderr.write('no pin added: ' + String(e && e.message || e) + '\n'); process.exitCode = 1; });
} else if (require.main === module && process.argv[2] === '--tree') {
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
  process.stderr.write('usage: node tools/old-board.js [--write] | --pins | --add-pin | --tree <version> <artifact> <sha256>\n');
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

module.exports = { pins, pinProblem, cacheDir, verify, treeHash, cachedIsGood, download, fetchInto, ensureEngine, shownBy, format, differences, shownFile, builtText, check,
  GRACE_DAYS, ROLLING_KEPT, production, pinVerdict, pinCheck, pinsCommand, addPin };
