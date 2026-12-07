'use strict';
/* kosmos#10418: run INSIDE a child process, one per released engine. Asks that engine's own code what a board on
   that release shows for a given catalogue: the teams of "Create a Team" (and each one's members, as the confirm
   screen reads them), the roles and the headings. It prints one JSON line and nothing else on stdout.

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

const out = (o) => { process.stdout.write(JSON.stringify(o) + '\n'); };
// Everything the engine hands the screens for one team or role, as 12 hex: a changed label, blurb, member title,
// suggested name or role text changes it, without the shown file holding the text itself.
const mark = (v) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 12);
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
  if (!listed || listed.ok !== true) { out({ version, ran: true, ok: false, because: String(listed && listed.because) }); process.exit(0); }
  const teams = listed.teams.map((t) => {
    const d = seed.detail(t.key);
    return {
      key: t.key, kind: t.kind, group: t.group === undefined ? null : t.group, count: t.count,
      members: d && d.ok === true ? d.members.map((m) => m.slot + ':' + m.role) : 'REFUSED: ' + String(d && d.because),
      text: mark([t, d]),
    };
  });
  const raw = typeof cat.rawRoles === 'function' ? cat.rawRoles() : null;
  // rawRoles is a list of roles in newer engines and a map by key in older ones; both become "key text-mark".
  const pairs = Array.isArray(raw) ? raw.map((r) => [r && r.key, r]) : raw && typeof raw === 'object' ? Object.entries(raw) : null;
  const roles = pairs ? pairs.map(([k, r]) => String(k) + ' ' + mark(r)).sort() : 'NO rawRoles';
  const groups = typeof cat.groupOrder === 'function' ? cat.groupOrder() : 'NO groupOrder';
  out({ version, ran: true, ok: true, teams, roles, groups });
} catch (e) {
  out({ ran: false, because: String(e && e.stack || e).split('\n').slice(0, 4).join(' | ') });
  process.exit(1);
}
