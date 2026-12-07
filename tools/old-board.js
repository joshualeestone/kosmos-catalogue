'use strict';
/**
 * kosmos#10418: what a RELEASED board shows for the catalogue this repository builds.
 *
 * The catalogue's other checks read the JSON themselves. This one asks released board engines, by running their own
 * code: each engine pinned in old-boards.json is downloaded from the published release, verified by its sha256, and
 * given the built catalogue signed with a throwaway key (tools/old-board-run.js). What it lists (the teams of
 * "Create a Team" with each one's members, the roles, the headings) is compared with old-board/shown-<version>.json.
 *
 * Those files are what the same engines showed for the catalogue on main, which is the one last published. A team
 * or role that appears, disappears or changes shape for a released board is a difference, and a difference is red
 * until the pull request changes the shown file too. That edit is the declaration: a reviewer reads, in the diff,
 * exactly what released boards will newly show.
 *
 *   node tools/old-board.js            check; exit 1 with every difference
 *   node tools/old-board.js --write    rewrite old-board/shown-*.json from this build (then review the diff)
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

function pins() {
  const p = JSON.parse(fs.readFileSync(PINS_FILE, 'utf8'));
  if (!p || typeof p.base !== 'string' || !Array.isArray(p.engines) || p.engines.length < 2) throw new Error('old-boards.json must name a base and at least two engines');
  for (const e of p.engines) {
    if (!/^\d+\.\d+\.\d+$/.test(String(e.version)) || !/^[0-9a-f]{64}$/.test(String(e.sha256)) || !/^[A-Za-z0-9._-]+\.tar\.gz$/.test(String(e.artifact))) {
      throw new Error('old-boards.json: a pin needs a version, a .tar.gz artifact name and a 64-hex sha256: ' + JSON.stringify(e));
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

/** The engine's app folder for one pin: from the cache when it holds this exact pin, else downloaded and verified. */
async function ensureEngine(pin, base, dir = cacheDir()) {
  const home = path.join(dir, pin.version + '-' + pin.sha256.slice(0, 16));
  const app = path.join(home, 'app');
  const mark = path.join(home, 'verified');
  if (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8').trim() === pin.sha256 && fs.existsSync(path.join(app, 'engine', 'catalogue.js'))) return app;
  fs.rmSync(home, { recursive: true, force: true });
  fs.mkdirSync(home, { recursive: true });
  const url = base.replace(/\/+$/, '') + '/' + pin.artifact;
  const archive = path.join(home, pin.artifact);
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`engine ${pin.version}: ${url} answered ${res.status}`);
  fs.writeFileSync(archive, Buffer.from(await res.arrayBuffer()));
  verify(archive, pin.sha256, 'engine ' + pin.version);
  // Only the engine's code and its version: nothing else in the release is run or kept.
  const tar = spawnSync('tar', ['-xzf', archive, '-C', home, 'app/engine', 'app/package.json'], { encoding: 'utf8' });
  if (tar.status !== 0) throw new Error(`engine ${pin.version}: tar failed: ${String(tar.stderr || tar.error).slice(0, 300)}`);
  fs.rmSync(archive, { force: true });
  const version = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).version;
  if (version !== pin.version) throw new Error(`engine ${pin.version}: the archive holds version ${version}`);
  fs.writeFileSync(mark, pin.sha256 + '\n');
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
    const r = spawnSync(process.execPath, [RUNNER, app, file, data], { encoding: 'utf8', timeout: 120000, maxBuffer: 64 * 1024 * 1024 });
    const line = String(r.stdout || '').trim().split('\n').pop() || '';
    let got = null;
    try { got = JSON.parse(line); } catch { /* reported below */ }
    if (!got || got.ran !== true) {
      throw new Error('the released engine could not be run: ' + (got && got.because ? got.because : String(r.stderr || r.error || 'no output').slice(0, 400)));
    }
    if (got.ok !== true) return { version: got.version, refused: got.because };
    if (!Array.isArray(got.roles) || !Array.isArray(got.groups)) throw new Error(`engine ${got.version} has no way to list roles or headings: ${JSON.stringify([got.roles, got.groups]).slice(0, 200)}`);
    return { version: got.version, teams: got.teams, roles: got.roles, groups: got.groups };
  } finally { fs.rmSync(run, { recursive: true, force: true }); }
}

/** The shown file's text: one team a line, so a pull request's diff reads as a list of what changed. */
function format(shown) {
  if (shown.refused !== undefined) return JSON.stringify({ version: shown.version, refused: shown.refused }, null, 2) + '\n';
  const teams = shown.teams.map((t) => '    ' + JSON.stringify(t)).join(',\n');
  const roles = shown.roles.map((r) => '    ' + JSON.stringify(r)).join(',\n');
  const groups = shown.groups.map((g) => '    ' + JSON.stringify(g)).join(',\n');
  return `{\n  "version": ${JSON.stringify(shown.version)},\n  "teams": [\n${teams}\n  ],\n  "roles": [\n${roles}\n  ],\n  "groups": [\n${groups}\n  ]\n}\n`;
}

/** Every difference between what was shown before and what is shown now, in words; [] when none. */
function differences(before, now) {
  const out = [];
  if (before.refused !== undefined || now.refused !== undefined) {
    if (before.refused !== now.refused) out.push(`the engine ${now.refused !== undefined ? 'now REFUSES the catalogue: ' + now.refused : 'no longer refuses the catalogue'}`);
    return out;
  }
  const byKey = (list) => new Map(list.map((t) => [t.key, t]));
  const b = byKey(before.teams), n = byKey(now.teams);
  for (const [key, t] of n) {
    if (!b.has(key)) { out.push(`team ${key} APPEARS (${t.kind}, ${Array.isArray(t.members) ? t.members.length + ' members' : t.members})`); continue; }
    const was = JSON.stringify(b.get(key)), is = JSON.stringify(t);
    if (was !== is) out.push(`team ${key} CHANGES: was ${was}, now ${is}`);
  }
  for (const key of b.keys()) if (!n.has(key)) out.push(`team ${key} DISAPPEARS`);
  const order = (list) => list.map((t) => t.key).join(' ');
  if (!out.length && order(before.teams) !== order(now.teams)) out.push('the teams are listed in a different order');
  const br = new Set(before.roles), nr = new Set(now.roles);
  for (const r of nr) if (!br.has(r)) out.push(`role ${r} APPEARS`);
  for (const r of br) if (!nr.has(r)) out.push(`role ${r} DISAPPEARS`);
  if (JSON.stringify(before.groups) !== JSON.stringify(now.groups)) out.push(`the headings change: was ${JSON.stringify(before.groups)}, now ${JSON.stringify(now.groups)}`);
  return out;
}

function shownFile(version) { return path.join(SHOWN_DIR, `shown-${version}.json`); }

/** The catalogue this checkout builds, as the bytes a board would download. */
function builtText(root = REPO) {
  const { text, problems } = require(path.join(REPO, 'build.js')).build({ root, serial: Math.floor(Date.now() / 1000) });
  if (problems && problems.length) throw new Error('the catalogue does not build: ' + problems.join('; '));
  return text;
}

/** Runs the whole check. Returns { ok, report: [lines] }; throws when an engine could not be fetched or run. */
async function check({ text = builtText(), write = false } = {}) {
  const p = pins();
  const report = [];
  let ok = true;
  for (const pin of p.engines) {
    const app = await ensureEngine(pin, p.base);
    const now = shownBy(app, text);
    if (now.version !== pin.version) throw new Error(`engine ${pin.version} reports itself as ${now.version}`);
    const file = shownFile(pin.version);
    if (write) {
      fs.mkdirSync(SHOWN_DIR, { recursive: true });
      fs.writeFileSync(file, format(now));
      report.push(`${pin.version}: wrote ${path.relative(REPO, file)} (${now.refused !== undefined ? 'REFUSED' : now.teams.length + ' teams, ' + now.roles.length + ' roles'})`);
      continue;
    }
    if (!fs.existsSync(file)) { ok = false; report.push(`${pin.version}: ${path.relative(REPO, file)} is missing; run node tools/old-board.js --write and review it`); continue; }
    const diffs = differences(JSON.parse(fs.readFileSync(file, 'utf8')), now);
    if (diffs.length) {
      ok = false;
      report.push(`A board on ${pin.version} would show something it does not show today:`);
      for (const d of diffs) report.push('  - ' + d);
    } else {
      report.push(`${pin.version}: shows what it showed (${now.refused !== undefined ? 'REFUSED' : now.teams.length + ' teams, ' + now.roles.length + ' roles'})`);
    }
  }
  if (!ok) {
    report.push('If released boards are MEANT to show this, declare it: run node tools/old-board.js --write and commit old-board/ with the change.');
    report.push('If not, the change must stay out of what released boards read (see workflowTeams in the README).');
  }
  return { ok, report };
}

if (require.main === module) {
  check({ write: process.argv.includes('--write') }).then(({ ok, report }) => {
    process.stdout.write(report.join('\n') + '\n');
    process.exit(ok ? 0 : 1);
  }, (e) => {
    process.stderr.write('old-board check could not run: ' + String(e && e.message || e) + '\n');
    process.exit(1);
  });
}

module.exports = { pins, cacheDir, verify, ensureEngine, shownBy, format, differences, shownFile, builtText, check };
