'use strict';
/* kosmos#10418: run INSIDE a child process, one per released engine. Asks that engine's own code what a board on
   that release lists for a given catalogue: the teams of "Create a Team", the roles, and the headings, each by
   its key and the heading it sits under. It prints one JSON line and nothing else on stdout.

   Built on the hand script that proved kosmos-catalogue#19 (old-board-lists-10411.js, by the builder of kosmos#10411):
   the catalogue's exact bytes are signed with a throwaway key handed to the engine's own test seam, in a data
   folder made for this run, so the engine verifies and parses them exactly as it would a download.

   usage: node old-board-run.js <engine app folder> <catalogue.json> <data folder> */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const [app, file, data] = process.argv.slice(2);
// Before any engine file loads: the engine reads its data folder and home from these once.
process.env.AGENT_WORKFORCE_DATA = data;
process.env.HOME = data;
process.env.USERPROFILE = data;

// Written whole before the process ends: process.stdout.write to a pipe is not finished by an exit that follows
// it at once (on macOS only the first 64 KB arrive), and this line grows with the catalogue.
const out = (o) => {
  const b = Buffer.from(JSON.stringify(o) + '\n');
  for (let at = 0; at < b.length;) {
    try { at += fs.writeSync(1, b, at); } catch (e) { if (e.code !== 'EAGAIN') throw e; }
  }
};
// What the engine writes to its error output, kept: a refusal's reason is only there.
const said = [];
const errWrite = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, ...rest) => { said.push(String(chunk)); return errWrite(chunk, ...rest); };
try {
  const version = JSON.parse(fs.readFileSync(path.join(app, 'package.json'), 'utf8')).version;
  const text = fs.readFileSync(file, 'utf8');
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const sig = crypto.sign(null, Buffer.from(text, 'utf8'), privateKey).toString('base64');
  const cat = require(path.join(app, 'engine', 'catalogue'));
  if (typeof cat.useKeyForTest !== 'function') throw new Error('this engine has no useKeyForTest seam');
  const cache = cat.cacheFile();
  if (!path.resolve(cache).startsWith(path.resolve(data) + path.sep)) throw new Error('the engine would write outside the run folder: ' + cache);
  fs.mkdirSync(path.dirname(cache), { recursive: true });
  fs.writeFileSync(cache, JSON.stringify({ text, sig }));
  cat.useKeyForTest(publicKey.export({ type: 'spki', format: 'pem' }));
  const seed = require(path.join(app, 'engine', 'teamseed'));
  const listed = seed.list();
  if (!listed || listed.ok !== true) {
    // The listing answers with the sentence a user sees ("not downloaded yet"); the engine says WHY it would not
    // hold these bytes on its error output, which is what the author of the change needs.
    const why = said.join(' ').replace(/\s+/g, ' ').trim().slice(0, 600);
    out({ version, ran: true, ok: false, because: (why || 'it gave no reason') + ' (what a user is told: ' + String(listed && listed.because) + ')' });
    process.exit(0);
  }
  // Listed is not yet makeable: the engine checks each member only when the team is created (a role this release
  // does not have, for one). Asked here with the engine's own check, so a team a released board would list and then
  // fail to make is named.
  if (typeof cat.memberProblem !== 'function') throw new Error('this engine has no memberProblem to ask whether a team can be made');
  const cannot = (key) => {
    const d = seed.detail(key);
    if (!d || d.ok !== true) return String(d && d.because);
    for (const m of d.members) { const why = cat.memberProblem(key, m.slot, {}); if (why) return String(why); }
    return null;
  };
  // A team's place is its kind (business or personal) and, on engines that read it, its heading.
  const teams = listed.teams.map((t) => {
    const why = cannot(t.key);
    return { key: String(t.key), kind: t.kind === undefined ? null : t.kind, group: t.group === undefined ? null : t.group, ...(why ? { cannot: why } : {}) };
  });
  const raw = typeof cat.rawRoles === 'function' ? cat.rawRoles() : null;
  const roles = Array.isArray(raw) ? raw.map((r) => ({ key: String(r && r.key), group: r && r.group !== undefined ? r.group : null })) : 'NO rawRoles';
  const groups = typeof cat.groupOrder === 'function' ? cat.groupOrder() : 'NO groupOrder';
  out({ version, ran: true, ok: true, teams, roles, groups });
  // Ended here, like the refusal above: an engine that left a timer open must not hold the check for its timeout.
  process.exit(0);
} catch (e) {
  out({ ran: false, because: String(e && e.stack || e).split('\n').slice(0, 4).join(' | ') });
  process.exit(1);
}
