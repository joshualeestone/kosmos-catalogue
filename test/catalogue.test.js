'use strict';
/**
 * The catalogue's own rules, checked against the source files and the built catalogue.json.
 * Moved from the Kosmos repo's engine/catalogue.test.js (joshualeestone/kosmos#4632); the checks
 * that need Kosmos itself (the names create accepts, the role picker, the instruction file a team
 * member gets) stay there and run against the catalogue Kosmos downloads.
 *
 *   node --test test/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const build = require('../build');
const source = require('../lib/source');

const REPO = path.join(__dirname, '..');
const built = () => build.build().catalogue;
/** Bytes the builder takes as a WebP file: a RIFF container of form type WEBP whose size field
 *  covers the whole file, with a VP8 chunk first. */
const webp = (tail = '') => {
  const body = Buffer.concat([Buffer.from('WEBPVP8 ', 'latin1'), Buffer.alloc(4), Buffer.from(tail)]);
  const head = Buffer.from('RIFF\0\0\0\0', 'latin1');
  head.writeUInt32LE(body.length, 4);
  return Buffer.concat([head, body]);
};
// A value exported in the developer's shell must not reach the tests that build.
delete process.env.CATALOGUE_PREVIOUS_SERIAL;

/** A throwaway copy of the source files, for tests that break one. */
function copyRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-copy-'));
  for (const f of ['groups.json', 'team-groups.json', 'group-looks.json', 'settings.json', 'kosmos-builtin-roles.json', 'roles', 'teams', 'modules']) fs.cpSync(path.join(REPO, f), path.join(dir, f), { recursive: true });
  return dir;
}

test('the sources pass every check the builder makes', () => {
  assert.deepEqual(build.build().problems, []);
});

test('every role file reads back to the same text it was written from', () => {
  for (const key of fs.readdirSync(path.join(REPO, 'roles')).filter((n) => !n.startsWith('.'))) {
    const text = fs.readFileSync(path.join(REPO, 'roles', key, 'role.md'), 'utf8');
    const { role, problems } = source.parseRole(key, text);
    assert.deepEqual(problems, [], key);
    assert.equal(source.roleText(role), text, `${key}: role.md is not in the canonical layout`);
  }
});

test('every role opens with the line the board reads, and keys are lowercase words', () => {
  const c = built();
  assert.ok(c.roles.length > 0);
  for (const r of c.roles) {
    assert.match(r.key, /^[a-z0-9]+(-[a-z0-9]+)*$/, `${r.key}: key`);
    assert.match(r.instructions[0], /^You are \*\*\{\{NAME\}\}\*\*, (a|an) [^\n]+\.$/, `${r.key} does not open "You are **{{NAME}}**, a ..."`);
    assert.ok(c.groups.includes(r.group), `${r.key}: unknown group`);
  }
});

test('teams: unique keys and ranks, a lead plus 1 to 5 reports, every member complete', () => {
  // kosmos#10403: across both lists, since a marketplace board holds both.
  const all = [...built().teams, ...built().workflowTeams];
  assert.equal(new Set(all.map((t) => t.key)).size, all.length, 'two teams share a key');
  for (const kind of ['business', 'personal']) {
    const ranks = all.filter((t) => t.kind === kind).map((t) => t.rank);
    assert.equal(new Set(ranks).size, ranks.length, `two ${kind} teams share a rank`);
  }
  const ids = new Set();
  for (const t of all) {
    assert.ok(['business', 'personal'].includes(t.kind));
    const leads = t.members.filter((m) => m.reportsTo === null);
    assert.equal(leads.length, 1, `${t.key} has ${leads.length} leads`);
    assert.equal(leads[0].slot, 'lead');
    const reports = t.members.filter((m) => m.reportsTo !== null);
    assert.ok(reports.length >= 1 && reports.length <= 5, `${t.key} has ${reports.length} reports`);
    assert.ok(reports.every((m) => m.reportsTo === 'lead'));
    assert.equal(new Set(t.members.map((m) => m.slot)).size, t.members.length, `${t.key} repeats a slot`);
    for (const m of t.members) {
      assert.ok(m.title && m.name && m.role && Array.isArray(m.focus), `${t.key}/${m.slot}: incomplete`);
      for (const f of ['id', 'apparentAge', 'presentation', 'heritage', 'hair', 'attire', 'expression', 'prompt']) {
        assert.ok(typeof m.avatar[f] === 'string' && m.avatar[f], `${t.key}/${m.slot}: avatar.${f} missing`);
      }
      assert.ok(!ids.has(m.avatar.id), `avatar id ${m.avatar.id} repeats`);
      ids.add(m.avatar.id);
      if (m.avatar.image !== null) {
        assert.equal(build.sha256(fs.readFileSync(path.join(REPO, m.avatar.image))), m.avatar.imageSha256, `${m.avatar.image}: hash`);
      } else assert.equal(m.avatar.imageSha256, null);
    }
    assert.ok(t.label && t.blurb && t.purpose && t.project && t.project.name && t.project.goal, `${t.key}: missing text`);
    assert.match(t.caution, /lead briefs the rest of the team/);
  }
});

test('suggested names are unique across the whole catalogue, so two seeded teams can share a board', () => {
  const names = [...built().teams, ...built().workflowTeams].flatMap((t) => t.members.map((m) => build.slugFor(m.name)));
  assert.equal(new Set(names).size, names.length);
});

test('no em dash in any spelling anywhere in the catalogue, and the builder refuses each one', () => {
  const blob = JSON.stringify(built());
  for (const s of build.EM_DASHES) assert.ok(!blob.includes(s), `found ${JSON.stringify(s)}`);
  // CONTROL: each spelling planted in a team focus line is refused.
  for (const s of build.EM_DASHES) {
    const { teamsSource } = source.read();
    teamsSource.teams[3].members[1].focus = [`Keep the books ${s} weekly.`];
    assert.ok(build.build({ teamsSource }).problems.some((p) => /em dash/.test(p)), `${JSON.stringify(s)} got through`);
  }
  const { teamsSource } = source.read();
  teamsSource.teams[1].members[1].focus = ['Keep &#0' + '8212; the list.'];   // built here, so this file carries no entity
  assert.ok(build.build({ teamsSource }).problems.some((p) => /em dash/.test(p)), 'a zero-padded entity got through');
});

test('the builder refuses a broken team', () => {
  const noLead = source.read().teamsSource; noLead.teams[0].members[0].slot = 'chief';
  assert.ok(build.build({ teamsSource: noLead }).problems.some((p) => /exactly one lead/.test(p)));
  const tooFew = source.read().teamsSource; tooFew.teams[0].members = tooFew.teams[0].members.slice(0, 1);
  assert.ok(build.build({ teamsSource: tooFew }).problems.some((p) => /needs 1 to 5 reports, has 0/.test(p)));
  // Josh 09-30 17:27: a lead and one report (2 people) is a team; a lead and 6 reports is not.
  const small = source.read().teamsSource; small.teams[0].members = small.teams[0].members.slice(0, 2);
  assert.ok(!build.build({ teamsSource: small }).problems.some((p) => /reports, has/.test(p)), 'a lead and one report was refused');
  const big = source.read().teamsSource; const extra = big.teams[1].members.filter((m) => m.slot !== 'lead').map((m, i) => ({ ...m, slot: `extra-${i}`, name: `Extra${'abcdefghij'[i]}` }));
  big.teams[0].members = big.teams[0].members.concat(extra).slice(0, 7);
  assert.ok(build.build({ teamsSource: big }).problems.some((p) => /needs 1 to 5 reports, has 6/.test(p)));
  const twin = source.read().teamsSource; twin.teams[1].members[1].name = twin.teams[0].members[0].name.toUpperCase();
  assert.ok(build.build({ teamsSource: twin }).problems.some((p) => /suggested name/.test(p)));
});

test('kosmos#11093: every workflow team names its working order, each member once, and the build carries it', () => {
  const c = built();
  for (const t of c.workflowTeams) {
    assert.ok(Array.isArray(t.flowOrder), t.key + ' has no flowOrder');
    assert.deepEqual([...t.flowOrder].sort(), t.members.map((m) => m.slot).sort(), t.key);
  }
  assert.ok(c.teams.every((t) => t.flowOrder === undefined), 'a team with no workflow carries a flowOrder');
  const ap = c.workflowTeams.find((t) => t.key === 'accounts-payable');
  assert.deepEqual(ap.flowOrder, ['lead', 'intake', 'match', 'exceptions', 'approvals']);
});

test('kosmos#11093: a flowOrder that leaves out, repeats or invents a slot is refused, and so is one on a team with no workflow', () => {
  const refused = (change) => {
    const src = source.read().teamsSource;
    const t = src.teams.find((x) => x.key === 'accounts-payable');
    change(t, src);
    return build.build({ teamsSource: src }).problems.filter((p) => /flowOrder/.test(p));
  };
  assert.deepEqual(refused(() => {}), [], 'CONTROL: the committed order passes');
  assert.match(refused((t) => { t.flowOrder = t.flowOrder.slice(1); }).join(' '), /leaves out "lead"/);
  assert.match(refused((t) => { t.flowOrder = [...t.flowOrder, 'lead']; }).join(' '), /names "lead" twice/);
  assert.match(refused((t) => { t.flowOrder = t.flowOrder.map((s) => (s === 'match' ? 'matcher' : s)); }).join(' '), /"matcher", which is not a member's slot/);
  assert.match(refused((t) => { t.flowOrder = 'lead'; }).join(' '), /must be a list of member slots/);
  assert.match(refused((t) => { t.flowOrder = [1, ...t.flowOrder]; }).join(' '), /must be a list of member slots/);
  assert.match(refused((t) => { t.flowOrder = null; }).join(' '), /must be a list of member slots/);
  assert.equal(refused((t) => { t.flowOrder = []; }).filter((p) => /leaves out/.test(p)).length, 5, 'an empty list leaves out all five');
  assert.match(refused((t, src) => { const plain = src.teams.find((x) => x.workflow === undefined); plain.flowOrder = plain.members.map((m) => m.slot); }).join(' '), /only for a team with a workflow/);
});

test('kosmos#11093: every workflow team but policy-answers names its person steps, in working order, and the build carries them', () => {
  const c = built();
  // policy-answers answers the person's own questions: nothing in its words waits for a sign-off, so it has none.
  const NO_PERSON_STEPS = ['policy-answers'];
  for (const t of c.workflowTeams) {
    if (NO_PERSON_STEPS.includes(t.key)) { assert.equal(t.personSteps, undefined, t.key); continue; }
    assert.ok(Array.isArray(t.personSteps) && t.personSteps.length, t.key + ' has no personSteps');
    const at = t.personSteps.map((x) => t.flowOrder.indexOf(x.from));
    assert.deepEqual(at, [...at].sort((a, b) => a - b), t.key + ': person steps follow flowOrder');
    for (const x of t.personSteps) {
      assert.deepEqual(Object.keys(x), ['from', 'does', 'what', 'named'], t.key);
      assert.ok(build.PERSON_STEP_VERBS.includes(x.does), t.key + ' ' + x.does);
    }
  }
  assert.ok(c.teams.every((t) => t.personSteps === undefined), 'a team with no workflow carries personSteps');
  const mec = c.workflowTeams.find((t) => t.key === 'month-end-close');
  assert.deepEqual(mec.personSteps.map((x) => x.does), ['sign', 'sign', 'approve', 'post']);
  assert.ok(mec.personSteps.every((x) => x.named === true), 'Month-End setup names who signs, approves and posts');
});

test('kosmos#11093: personSteps with an unknown slot or verb, a long or blank line, a missing named, an extra field, or on a team with no workflow is refused', () => {
  const refused = (change) => {
    const src = source.read().teamsSource;
    const t = src.teams.find((x) => x.key === 'accounts-payable');
    change(t, src);
    return build.build({ teamsSource: src }).problems.filter((p) => /personSteps/.test(p));
  };
  assert.deepEqual(refused(() => {}), [], 'CONTROL: the committed steps pass');
  assert.match(refused((t) => { t.personSteps[0].from = 'nobody'; }).join(' '), /"nobody", which is not a member's slot/);
  const bad = source.read().teamsSource;
  bad.teams.find((x) => x.key === 'accounts-payable').personSteps[0].from = 'nobody';
  assert.equal(build.build({ teamsSource: bad }).catalogue.workflowTeams.find((x) => x.key === 'accounts-payable').personSteps, undefined, 'a refused list is not carried');
  assert.ok(Array.isArray(built().workflowTeams.find((x) => x.key === 'accounts-payable').personSteps), 'CONTROL: a valid list is carried');
  assert.match(refused((t) => { t.personSteps[0].what = 'each\tinvoice'; }).join(' '), /1 to 60 characters/);
  assert.match(refused((t) => { t.personSteps[0].what = 'each  invoice'; }).join(' '), /1 to 60 characters/);
  assert.match(refused((t) => { t.personSteps.reverse(); }).join(' '), /must follow flowOrder/);
  assert.match(refused((t) => { delete t.flowOrder; }).join(' '), /needs the team's flowOrder/);
  const broken = (t) => { t.flowOrder = t.flowOrder.slice(1); t.personSteps.reverse(); };
  assert.deepEqual(refused(broken), [], 'a broken flowOrder is reported by flowOrder alone, never as a personSteps order');
  const bb = source.read().teamsSource; broken(bb.teams.find((x) => x.key === 'accounts-payable'));
  assert.ok(build.build({ teamsSource: bb }).problems.some((p) => /accounts-payable: flowOrder leaves out/.test(p)), 'CONTROL: the broken flowOrder is refused');
  assert.match(refused((t) => { t.personSteps[0].does = 'launch'; }).join(' '), /does "launch", not one of/);
  assert.match(refused((t) => { t.personSteps[0].what = 'x'.repeat(61); }).join(' '), /1 to 60 characters/);
  assert.equal(refused((t) => { t.personSteps[0].what = 'x'.repeat(60); }).length, 0, 'CONTROL: exactly 60 passes');
  assert.match(refused((t) => { t.personSteps[0].what = ' each invoice'; }).join(' '), /1 to 60 characters/);
  assert.match(refused((t) => { t.personSteps[0].what = ''; }).join(' '), /1 to 60 characters/);
  assert.match(refused((t) => { delete t.personSteps[0].named; }).join(' '), /named must be true or false/);
  assert.match(refused((t) => { t.personSteps[0].named = 'yes'; }).join(' '), /named must be true or false/);
  assert.match(refused((t) => { t.personSteps[0].after = 'lead'; }).join(' '), /unknown field "after"/);
  assert.match(refused((t) => { t.personSteps.push({ ...t.personSteps[0] }); }).join(' '), /repeats an earlier entry/);
  assert.match(refused((t) => { t.personSteps[0] = 'approve'; }).join(' '), /must be an object/);
  assert.match(refused((t) => { t.personSteps = []; }).join(' '), /at least one person step/);
  assert.match(refused((t) => { t.personSteps = null; }).join(' '), /at least one person step/);
  assert.match(refused((t, src) => { const plain = src.teams.find((x) => x.workflow === undefined); plain.personSteps = [{ from: plain.members[0].slot, does: 'approve', what: 'it', named: false }]; }).join(' '), /only for a team with a workflow/);
});

test('two roles with one name are refused, whatever the case (#4555)', () => {
  const r = source.read().rolesSource;
  assert.deepEqual(build.build({ rolesSource: r }).problems.filter((p) => /is already the role/.test(p)), [], 'CONTROL: the sources have no two roles with one name');
  const twin = { ...r.roles[1], key: 'twin-of-one', label: r.roles[0].label.toUpperCase() };
  r.roles.push(twin);
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => p === `twin-of-one: the name ${JSON.stringify(twin.label)} is already the role ${r.roles[0].key}`));
  // A built-in role's name counts too: Kosmos lists its own roles in the same picker.
  const b = JSON.parse(fs.readFileSync(path.join(REPO, 'kosmos-builtin-roles.json'), 'utf8'));
  assert.equal(b.names.pm, 'Project Manager', 'premise: the built-in list carries the names');
  const r2 = source.read().rolesSource;
  r2.roles.push({ ...r2.roles[1], key: 'pm-twin', label: 'project manager' });
  assert.ok(build.build({ rolesSource: r2 }).problems.includes('pm-twin: the name "project manager" is already the role pm (built into Kosmos)'));
});

test('the builder refuses role text whose wrap would split a code span', () => {
  // 66 characters of words, then a span: "`kosmos" still fits the 76-column line and "msg" does not.
  const prefix = 'word '.repeat(13) + 'w';
  assert.equal(prefix.length, 66, 'premise: the prefix length that forces the split');
  const { rolesSource } = source.read();
  rolesSource.roles[0].desc = `${prefix} \`kosmos msg someone "hi"\` today.`;
  assert.ok(build.build({ rolesSource }).problems.some((p) => /code span is split/.test(p)));
});

test('a role folder no group lists, a listed role with no folder, and a wrapped paragraph are refused', () => {
  const dir = copyRepo();
  try {
    assert.deepEqual(build.build({ root: dir }).problems, [], 'CONTROL: the untouched copy passes');
    fs.mkdirSync(path.join(dir, 'roles', 'stray'));
    fs.writeFileSync(path.join(dir, 'roles', 'stray', 'role.md'), fs.readFileSync(path.join(REPO, 'roles', 'cos', 'role.md')));
    const groups = JSON.parse(fs.readFileSync(path.join(dir, 'groups.json'), 'utf8'));
    groups[0].roles.push('ghost');
    fs.writeFileSync(path.join(dir, 'groups.json'), JSON.stringify(groups));
    const cos = path.join(dir, 'roles', 'cos', 'role.md');
    const cosText = fs.readFileSync(cos, 'utf8');
    const wrapped = cosText.replace(/(## Who you are\n\n\S+) /, '$1\n');   // its first word on a line of its own
    assert.notEqual(wrapped, cosText, 'premise: the Who you are paragraph was wrapped');
    fs.writeFileSync(cos, wrapped);
    const p = build.build({ root: dir }).problems.join('\n');
    assert.match(p, /roles\/stray is not listed/);
    assert.match(p, /lists ghost, but roles\/ghost\/role\.md does not exist/);
    assert.match(p, /roles\/cos\/role\.md: Who you are must be one paragraph/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a team file must be named after its key', () => {
  const dir = copyRepo();
  try {
    const f = fs.readdirSync(path.join(dir, 'teams'))[0];
    fs.renameSync(path.join(dir, 'teams', f), path.join(dir, 'teams', 'renamed.json'));
    assert.ok(build.build({ root: dir }).problems.some((p) => /teams\/renamed\.json: its key is/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('nothing in the sources looks like a person\'s machine, address or credential (this repo is public)', () => {
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['.git', 'node_modules', 'dist'].includes(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } };
  walk(REPO);
  const bad = /\/Users\/|\/home\/[a-z]|C:\\\\Users|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}|github_pat_|ghp_[A-Za-z0-9]{20}|sk-[A-Za-z0-9]{20}|BEGIN [A-Z ]*PRIVATE KEY/;
  const hits = files.filter((f) => !f.endsWith('catalogue.test.js')).filter((f) => bad.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(hits.map((f) => path.relative(REPO, f)), []);
  // CONTROL: the pattern sees each shape it is for.
  for (const s of ['/Users/someone/x', 'a@b.co', 'ghp_' + 'a'.repeat(20)]) assert.ok(bad.test(s), s);
});

test('a signature verifies only for the exact bytes and the matching key', () => {
  const crypto = require('node:crypto');
  const { sign, verify } = require('../sign');
  const pair = () => crypto.generateKeyPairSync('ed25519');
  const a = pair();
  const b = pair();
  const priv = a.privateKey.export({ type: 'pkcs8', format: 'pem' });
  const pubA = a.publicKey.export({ type: 'spki', format: 'pem' });
  const pubB = b.publicKey.export({ type: 'spki', format: 'pem' });
  const bytes = Buffer.from(build.build().text);
  const sig = sign(bytes, priv);
  assert.equal(verify(bytes, sig, pubA), true, 'CONTROL: the matching key verifies');
  const tampered = Buffer.from(bytes); tampered[10] ^= 1;
  assert.equal(verify(tampered, sig, pubA), false, 'one changed byte still verified');
  assert.equal(verify(bytes, sig, pubB), false, 'another key verified');
  assert.equal(verify(bytes, 'not base64 at all', pubA), false);
});

test('the committed public key is an Ed25519 key', () => {
  const crypto = require('node:crypto');
  const key = crypto.createPublicKey(fs.readFileSync(path.join(REPO, 'signing-key.pub.pem'), 'utf8'));
  assert.equal(key.asymmetricKeyType, 'ed25519');
});

test('sign.js refuses a key that is not the committed one, and signs with the one that is', () => {
  const crypto = require('node:crypto');
  const { run, verify } = require('../sign');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-sign-'));
  try {
    fs.writeFileSync(path.join(dir, 'catalogue.json'), build.build({ serial: 1759190400 }).text);
    const pair = crypto.generateKeyPairSync('ed25519');
    const pem = pair.privateKey.export({ type: 'pkcs8', format: 'pem' });
    const pubFile = path.join(dir, 'pub.pem');
    fs.writeFileSync(pubFile, pair.publicKey.export({ type: 'spki', format: 'pem' }));
    // Against the committed public key, a fresh key is the wrong secret.
    const wrong = run({ pem, dist: dir });
    assert.equal(wrong.ok, false);
    assert.match(wrong.message, /does not verify against signing-key\.pub\.pem/);
    assert.equal(fs.existsSync(path.join(dir, 'catalogue.json.sig')), false, 'a .sig was written for the wrong key');
    assert.match(run({ dist: dir, publicKeyFile: pubFile }).message, /CATALOGUE_SIGNING_KEY is not set/);
    assert.match(run({ pem, dist: path.join(dir, 'none'), publicKeyFile: pubFile }).message, /does not exist/);
    fs.writeFileSync(path.join(dir, 'bad.pem'), 'not a key');
    assert.match(run({ pem, dist: dir, publicKeyFile: path.join(dir, 'bad.pem') }).message, /cannot be read as a public key/);
    // CONTROL: the matching public key signs, and the signature verifies over the exact file.
    const good = run({ pem, dist: dir, publicKeyFile: pubFile });
    assert.equal(good.ok, true, good.message);
    const sig = fs.readFileSync(path.join(dir, 'catalogue.json.sig'), 'utf8').trim();
    assert.equal(verify(fs.readFileSync(path.join(dir, 'catalogue.json')), sig, fs.readFileSync(pubFile, 'utf8')), true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a member role must exist in the catalogue or in Kosmos, and a catalogue role may not reuse a built-in key', () => {
  const t = source.read().teamsSource;
  t.teams[0].members[1].role = 'no-such-role';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /role "no-such-role" is neither/.test(p)));
  const r = source.read().rolesSource;
  r.roles[0].key = 'pm';
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /pm: Kosmos already has a built-in role/.test(p)));
  // CONTROL: a member on a built-in role (the accounting team's books) passes as it is.
  const members = source.read().teamsSource.teams.flatMap((x) => x.members);
  assert.ok(members.some((m) => m.role === 'books'), 'premise: some member uses a built-in role');
  assert.deepEqual(build.build().problems, []);
});

test('a portrait is published with its sha256 inside the signed catalogue, and a linked one is refused', () => {
  const dir = copyRepo();
  try {
    const id = build.build().catalogue.teams[0].members[0].avatar.id;
    fs.mkdirSync(path.join(dir, 'avatars'));
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), webp('image bytes'));
    const a = build.build({ root: dir, portraits: true }).catalogue.teams.flatMap((t) => t.members).find((m) => m.avatar.id === id).avatar;
    assert.equal(a.image, `avatars/${id}.webp`);
    assert.equal(a.imageSha256, build.sha256(webp('image bytes')));
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), 'not an image');
    assert.ok(build.build({ root: dir }).problems.some((p) => /is not a WebP image/.test(p)));
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), webp('x'.repeat(512 * 1024)));
    assert.ok(build.build({ root: dir }).problems.some((p) => /larger than/.test(p)));
    fs.rmSync(path.join(dir, 'avatars', id + '.webp'));
    fs.symlinkSync(path.join(REPO, 'README.md'), path.join(dir, 'avatars', id + '.webp'));
    assert.ok(build.build({ root: dir }).problems.some((p) => /must be a regular file/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

/* kosmos#10406: agents of this catalogue that have no portrait yet. No team member since kosmos#10407 (the 15 of the
   slice D workflow teams were made with an image tool to the published set's size and look). A team that
   arrives before its portraits lists its ids here: a portrait arriving for a listed id turns the test below red
   until its id is taken off. Module agents (kosmos#10431, #10435) are written before PigeonPete paints them, so
   each new module adds its id here and the list grows with them. */
const AWAITING_PORTRAITS = [];   // empty since kosmos#10435: the second module's portrait (module-invoice-reader) arrived

test('kosmos#6257: portraits are published, and every member of this catalogue names its own', () => {
  // Turning PUBLISH_PORTRAITS off again is a decision to change this test, not a silent flip.
  assert.equal(build.PUBLISH_PORTRAITS, true);
  const crypto = require('node:crypto');
  const members = [...built().teams, ...built().workflowTeams].flatMap((t) => t.members).concat(built().modules.map((x) => x.agent));   // kosmos#10431: a module's agent too
  assert.ok(members.length > 0);
  for (const m of members) {
    const a = m.avatar;
    if (AWAITING_PORTRAITS.includes(a.id)) continue;
    assert.equal(a.image, `avatars/${a.id}.webp`, `${a.id} names no portrait`);
    const bytes = fs.readFileSync(path.join(REPO, a.image));
    assert.equal(a.imageSha256, crypto.createHash('sha256').update(bytes).digest('hex'), `${a.id} hash`);
  }
});

test('kosmos#10407: every portrait is a 512 by 512 lossy WebP, so a new one matches the published set', () => {
  const files = fs.readdirSync(path.join(REPO, 'avatars')).filter((n) => n.endsWith('.webp'));
  // A floor, raised by hand when portraits are added: a portrait that goes missing fails here, not only in the hash test.
  assert.ok(files.length >= 370, `only ${files.length} portraits`);
  for (const n of files) {
    const b = fs.readFileSync(path.join(REPO, 'avatars', n));
    assert.ok(b.length >= 30, `${n} is too short to be an image`);
    assert.equal(b.toString('latin1', 0, 4) + b.toString('latin1', 8, 16), 'RIFFWEBPVP8 ', `${n} is not a lossy WebP`);
    assert.deepEqual([b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff], [512, 512], `${n} is not 512 by 512`);
  }
});

test('kosmos#10406: every id awaiting a portrait is a real member and still has none (a listed id comes off when its portrait arrives)', () => {
  const ids = new Set([...built().teams, ...built().workflowTeams].flatMap((t) => t.members.map((m) => m.avatar.id)).concat(built().modules.map((x) => x.agent.avatar.id)));
  for (const id of AWAITING_PORTRAITS) {
    assert.ok(ids.has(id), `${id} is not a member: take it off AWAITING_PORTRAITS`);
    assert.equal(fs.existsSync(path.join(REPO, 'avatars', `${id}.webp`)), false, `${id} now has a portrait: take it off AWAITING_PORTRAITS`);
  }
});

test('kosmos#4720: portraits: false names none, the default follows PUBLISH_PORTRAITS, and bad ones are still refused', () => {
  const dir = copyRepo();
  try {
    const id = build.build().catalogue.teams[0].members[0].avatar.id;
    fs.mkdirSync(path.join(dir, 'avatars'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), webp('image bytes'));
    const c = build.build({ root: dir, portraits: false }).catalogue;
    const all = c.teams.flatMap((t) => t.members);
    assert.ok(all.length > 0);
    assert.deepEqual(all.filter((m) => m.avatar.image !== null || m.avatar.imageSha256 !== null).map((m) => m.avatar.id), []);
    // CONTROL: the same tree with portraits on names this one, so the check above can see a portrait.
    const on = build.build({ root: dir, portraits: true }).catalogue.teams.flatMap((t) => t.members).find((m) => m.avatar.id === id);
    assert.equal(on.avatar.image, `avatars/${id}.webp`);
    // The default is the switch: named exactly when PUBLISH_PORTRAITS is on.
    const dflt = build.build({ root: dir }).catalogue.teams.flatMap((t) => t.members).find((m) => m.avatar.id === id);
    assert.equal(dflt.avatar.image, build.PUBLISH_PORTRAITS ? `avatars/${id}.webp` : null);
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), 'not an image');
    assert.ok(build.build({ root: dir, portraits: false }).problems.some((p) => /is not a WebP image/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('the serial is written into the catalogue as given', () => {
  assert.equal(build.build({ serial: 1759190400 }).catalogue.serial, 1759190400);
  assert.equal(build.build().catalogue.serial, 0);
});

test('a key or slot that is not lowercase words and hyphens is refused before it names a file', () => {
  const t = source.read().teamsSource;
  t.teams[0].members[1].slot = '../../x';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /slot "\.\.\/\.\.\/x" must be lowercase/.test(p)));
  const k = source.read().teamsSource;
  k.teams[0].key = 'Bad Key';
  assert.ok(build.build({ teamsSource: k }).problems.some((p) => /team key "Bad Key"/.test(p)));
  const r = source.read().rolesSource;
  r.roles[0].key = 'a/b';
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /role key "a\/b"/.test(p)));
  // Two teams whose key and slot join to the same portrait id.
  const j = source.read().teamsSource;
  j.teams[0].key = 'x-y'; j.teams[0].members[1].slot = 'z';
  j.teams[1].key = 'x'; j.teams[1].members[1].slot = 'y-z';
  assert.ok(build.build({ teamsSource: j }).problems.some((p) => /portrait id x-y-z is used by/.test(p)));
  const dir = copyRepo();
  try {
    fs.writeFileSync(path.join(dir, 'groups.json'), JSON.stringify([{ group: 'G', roles: ['../escape'] }]));
    assert.ok(build.build({ root: dir }).problems.some((p) => /role key "\.\.\/escape"/.test(p)));
    fs.writeFileSync(path.join(dir, 'groups.json'), '{"not": "a list"}');
    assert.ok(build.build({ root: dir }).problems.some((p) => /groups\.json: must be a (JSON )?list/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a serial is refused when there is none or when the commit clock was ahead of now', () => {
  const now = 1759190400;
  assert.equal(build.serialProblem(now - 60, now), null, 'CONTROL: a past commit time is fine');
  assert.equal(build.serialProblem(now + 600, now), null, 'a small skew is allowed');
  assert.match(build.serialProblem(now + 7200, now), /later than now/);
  assert.match(build.serialProblem(0, now), /no serial/);
});

test('main: refuses outside a git checkout, and in one writes the catalogue with its serial and portraits', () => {
  const { execFileSync } = require('node:child_process');
  const dir = copyRepo();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-out-'));
  const quiet = (fn) => { const w = process.stdout.write; const e = process.stderr.write; process.stdout.write = () => true; process.stderr.write = () => true; try { return fn(); } finally { process.stdout.write = w; process.stderr.write = e; } };
  try {
    let said = '';
    const w0 = process.stderr.write;
    process.stderr.write = (t) => { said += t; return true; };
    try { assert.equal(build.main(['--check'], { root: dir, out, previousSerial: 0 }), 1, 'no git, no serial: refused'); } finally { process.stderr.write = w0; }
    assert.match(said, /no serial/);
    const id = build.build().catalogue.teams[0].members[0].avatar.id;
    fs.mkdirSync(path.join(dir, 'avatars'));
    fs.writeFileSync(path.join(dir, 'avatars', id + '.webp'), webp('portrait'));
    const git = (...a) => execFileSync('git', ['-C', dir, '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...a], { stdio: 'ignore', env: { ...build.withoutGitDir(), GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
    git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'x');
    assert.equal(quiet(() => build.main(['--check'], { root: dir, out })), 0);
    assert.equal(fs.readdirSync(out).length, 0, '--check wrote something');
    assert.equal(quiet(() => build.main([], { root: dir, out })), 0);
    const c = JSON.parse(fs.readFileSync(path.join(out, 'catalogue.json'), 'utf8'));
    assert.ok(c.serial > 1700000000, `serial ${c.serial} is not a commit time`);
    // kosmos#4720: the default follows PUBLISH_PORTRAITS; then an explicit portraits: true copies it.
    assert.equal(fs.existsSync(path.join(out, 'avatars')), build.PUBLISH_PORTRAITS, 'avatars/ written does not follow PUBLISH_PORTRAITS');
    assert.equal(quiet(() => build.main([], { root: dir, out, portraits: true })), 0);
    assert.deepEqual(fs.readFileSync(path.join(out, 'avatars', id + '.webp')), webp('portrait'));
    // A clock that says the commit is from the past means the same checkout is from the future.
    assert.equal(quiet(() => build.main(['--check'], { root: dir, out, nowS: c.serial - 7200 })), 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test('the hidden built-in roles count too: no catalogue key may be own or setup, and no member may use one', () => {
  const r = source.read().rolesSource;
  r.roles[0].key = 'setup';
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /setup: Kosmos already has a built-in role/.test(p)));
  const t = source.read().teamsSource;
  t.teams[0].members[1].role = 'own';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /role "own" is neither/.test(p)));
});

test('a member missing a title, an avatar field or a text focus line is reported, not thrown', () => {
  for (const spoil of [(m) => { delete m.title; }, (m) => { delete m.avatar.hair; }, (m) => { m.focus = [{}]; }, (m) => { delete m.avatar; }]) {
    const t = source.read().teamsSource;
    spoil(t.teams[0].members[1]);
    assert.ok(build.build({ teamsSource: t }).problems.some((p) => /needs a name, title, role, focus/.test(p)), spoil.toString());
  }
});

test('a new serial always exceeds the published one, even from a commit with a slow clock', () => {
  const { execFileSync } = require('node:child_process');
  const dir = copyRepo();
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-out-'));
  const w = process.stdout.write;
  try {
    execFileSync('git', ['-C', dir, 'init', '-q'], { stdio: 'ignore', env: build.withoutGitDir() });
    execFileSync('git', ['-C', dir, 'add', '-A'], { stdio: 'ignore', env: build.withoutGitDir() });
    execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', 'commit', '-q', '-m', 'x'], { stdio: 'ignore', env: build.withoutGitDir() });
    process.stdout.write = () => true;
    const serialAfter = (previousSerial) => { assert.equal(build.main([], { root: dir, out, previousSerial }), 0); return JSON.parse(fs.readFileSync(path.join(out, 'catalogue.json'), 'utf8')).serial; };
    const commit = serialAfter(0);
    assert.equal(serialAfter(commit + 100), commit + 101, 'a published serial ahead of the commit clock was not exceeded');
    assert.equal(serialAfter(commit - 100), commit, 'CONTROL: an older published serial leaves the commit time');
  } finally { process.stdout.write = w; fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(out, { recursive: true, force: true }); }
});

test('an avatars folder that is a link is refused, so nothing outside the repo is published', () => {
  const dir = copyRepo();
  const elsewhere = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-elsewhere-'));
  try {
    const id = build.build().catalogue.teams[0].members[0].avatar.id;
    fs.writeFileSync(path.join(elsewhere, id + '.webp'), webp());
    fs.symlinkSync(elsewhere, path.join(dir, 'avatars'));
    assert.ok(build.build({ root: dir }).problems.some((p) => /avatars\/: must be a folder/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(elsewhere, { recursive: true, force: true }); }
});

test('the builder itself refuses a team without its text, and a role with an empty caution or description', () => {
  for (const spoil of [(t) => { delete t.blurb; }, (t) => { delete t.project; }, (t) => { t.project.goal = ''; }]) {
    const ts = source.read().teamsSource;
    spoil(ts.teams[2]);
    assert.ok(build.build({ teamsSource: ts }).problems.some((p) => /needs a label, blurb, purpose/.test(p)), spoil.toString());
  }
  const base = fs.readFileSync(path.join(REPO, 'roles', 'cos', 'role.md'), 'utf8');
  assert.ok(source.parseRole('cos', base.replace(/^caution: .*$/m, 'caution:')).problems.some((p) => /caution is empty/.test(p)));
  assert.ok(source.parseRole('cos', base.replace(/---\n\n[^\n]+\n\n## Who/, '---\n\n \n\n## Who')).problems.some((p) => /description is empty/.test(p)));
  assert.deepEqual(source.parseRole('cos', base).problems, [], 'CONTROL');
});

test('the catalogue names the Kosmos roles it was checked against', () => {
  const list = JSON.parse(fs.readFileSync(path.join(REPO, 'kosmos-builtin-roles.json'), 'utf8'));
  assert.deepEqual(built().kosmosRoles, list.roles.concat(list.hidden).sort());
});

test('published-serial: a 404 is zero only before the first publish; every other failure stops the publish', () => {
  const { publishedSerial } = require('../published-serial');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-pub-'));
  try {
    const f = path.join(dir, 'p.json');
    const marker = path.join(dir, 'published');
    const none = path.join(dir, 'absent');
    fs.writeFileSync(marker, '');
    fs.writeFileSync(f, JSON.stringify({ serial: 1759190400 }));
    assert.deepEqual(publishedSerial(f, '200', 3, marker), { ok: true, serial: 1759190400 });
    assert.deepEqual(publishedSerial(f, '404', 0, none), { ok: true, serial: 0 }, 'the first publish');
    assert.match(publishedSerial(f, '404', 1, marker).because, /missing \(404\) although 1/);
    assert.match(publishedSerial(f, '200', 1, none).because, /marker is not committed/, 'after the first publish, no marker stops it');
    assert.match(publishedSerial(f, '503', 1, marker).because, /HTTP 503/);
    assert.match(publishedSerial(f, '000', 1, marker).because, /HTTP 000/);
    fs.writeFileSync(f, '{"no": "serial"}');
    assert.match(publishedSerial(f, '200', 1, marker).because, /no serial/);
    fs.writeFileSync(f, '<html>');
    assert.match(publishedSerial(f, '200', 1, marker).because, /not JSON/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('main refuses a published serial that is not a whole number', () => {
  const w = process.stderr.write;
  process.stderr.write = () => true;
  try { assert.equal(build.main(['--check'], { previousSerial: 'abc' }), 1); } finally { process.stderr.write = w; }
});

test('text Kosmos would read as a marker is refused: a template other than {{NAME}}, or an HTML comment', () => {
  for (const bad of ['{{TEAM}}', '<!-- kosmos:colleagues:start -->', '{{ NAME }}']) {
    const r = source.read().rolesSource;
    r.roles[1].how[0] = `Say ${bad} at the start.`;
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /template marker/.test(p)), bad);
    const t = source.read().teamsSource;
    t.teams[1].members[2].focus = [`Keep ${bad} here.`];
    assert.ok(build.build({ teamsSource: t }).problems.some((p) => /template marker/.test(p)), bad);
  }
  // CONTROL: {{NAME}} itself, which every role opens with, passes.
  assert.ok(built().roles.every((r) => r.instructions[0].includes('{{NAME}}')));
  assert.deepEqual(build.build().problems, []);
});

test('suggested names follow Kosmos\'s name rules and are unique by machine name', () => {
  assert.equal(build.nameProblem('Maya'), null, 'CONTROL');
  assert.equal(build.nameProblem('Dr. Maya Okafor'), null, 'CONTROL: a title and spaces are fine');
  for (const bad of ['M', ' Maya', 'Ma\tya', 'Maya!', 'x'.repeat(33), 'Kosmos Connect', 'Angel Discord', '.Net']) {
    assert.ok(build.nameProblem(bad), JSON.stringify(bad));
  }
  const t = source.read().teamsSource;
  t.teams[0].members[1].name = 'Mary Jo';
  t.teams[1].members[1].name = 'mary.jo';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /suggested name mary\.jo is used by/.test(p)));
  const u = source.read().teamsSource;
  u.teams[0].members[1].name = 'Z!';
  assert.ok(build.build({ teamsSource: u }).problems.some((p) => /Kosmos would refuse the name "Z!"/.test(p)));
});

test('the groups Kosmos\'s built-in roles sit in must stay in groups.json', () => {
  const r = source.read().rolesSource;
  r.GROUP_ORDER = r.GROUP_ORDER.filter((g) => g !== 'Building software');
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /group "Building software", so it must stay/.test(p)));
});

test('a role folder, role.md or team file that is a link is refused', () => {
  const dir = copyRepo();
  try {
    const cos = path.join(dir, 'roles', 'cos', 'role.md');
    fs.rmSync(cos);
    fs.symlinkSync(path.join(REPO, 'roles', 'cos', 'role.md'), cos);
    const team = fs.readdirSync(path.join(dir, 'teams'))[0];
    fs.rmSync(path.join(dir, 'teams', team));
    fs.symlinkSync(path.join(REPO, 'teams', team), path.join(dir, 'teams', team));
    const p = build.build({ root: dir }).problems.join('\n');
    assert.match(p, /roles\/cos: must be a folder holding a regular role\.md, not a link/);
    assert.match(p, new RegExp(`teams/${team.replace('.', '\\.')}: must be a regular file, not a link`));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('front matter without a value and an empty rule are refused', () => {
  const base = fs.readFileSync(path.join(REPO, 'roles', 'cos', 'role.md'), 'utf8');
  assert.ok(source.parseRole('cos', base.replace(/^caution: .*$/m, 'caution')).problems.some((p) => /has no "name: value"/.test(p)));
  assert.ok(source.parseRole('cos', base.replace(/^- Start each week.*$/m, '- ')).problems.some((p) => /empty rule/.test(p)));
});

test('a portrait no member names is reported', () => {
  const dir = copyRepo();
  try {
    fs.mkdirSync(path.join(dir, 'avatars'));
    fs.writeFileSync(path.join(dir, 'avatars', 'marketing-Lead.webp'), webp());
    assert.ok(build.build({ root: dir }).problems.some((p) => /avatars\/marketing-Lead\.webp: no member or module agent has the id/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('published-serial refuses a deployment count that is not a count', () => {
  const { main } = require('../published-serial');
  const w = process.stderr.write;
  const o = process.stdout.write;
  // A published catalogue answering 200, so the answer does not depend on whether this checkout
  // holds the committed `published` marker (a 404 does: after the first publish it is an outage).
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-count-'));
  const f = path.join(dir, 'p.json');
  let said = '';
  let out = '';
  process.stderr.write = (t) => { said += t; return true; };
  process.stdout.write = (t) => { out += t; return true; };
  try {
    fs.writeFileSync(f, JSON.stringify({ serial: 5 }));
    const bad = ['', 'null', '-1', '1.5', ' 1'];
    for (const n of bad) assert.equal(main([f, '200', n]), 1, JSON.stringify(n));
    assert.equal((said.match(/is not a count/g) || []).length, bad.length, 'refused for the count, not for another reason');
    assert.equal(main([f, '200', '0']), 0, 'CONTROL: a real count is accepted');
    assert.equal(out, '5', 'CONTROL: and the published serial is what it prints');
  } finally { process.stderr.write = w; process.stdout.write = o; fs.rmSync(dir, { recursive: true, force: true }); }
});

test('invisible and direction-changing characters are refused anywhere in a role, team or group', () => {
  for (const ch of ['\uFE0F', '\u{E0100}', '\u061C', '\u3164', '\u2800', '\uFFF9', '\u00A0', '\u202E', '\u200B', '\u2066', '\uFEFF', '\u0007', '\u{E0041}']) {
    const r = source.read().rolesSource;
    r.roles[2].who = r.roles[2].who.replace('You ', `You${ch} `);
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
    const t = source.read().teamsSource;
    t.teams[0].members[0].avatar.hair = `long${ch} hair`;
    assert.ok(build.build({ teamsSource: t }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
  const g = source.read().rolesSource;
  g.GROUP_ORDER.push(g.GROUP_ORDER[0]);
  assert.ok(build.build({ rolesSource: g }).problems.some((p) => /every group needs a name, once/.test(p)));
  // CONTROL: ordinary punctuation and accented letters pass.
  const ok = source.read().rolesSource;
  ok.roles[2].who = ok.roles[2].who.replace('You ', 'You (café, naïve) ');
  assert.deepEqual(build.build({ rolesSource: ok }).problems, []);
});

test('an unknown avatar field, or a file in avatars/ that is not a named portrait, is reported', () => {
  const t = source.read().teamsSource;
  t.teams[0].members[0].avatar.hairr = 'x';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /avatar with exactly/.test(p)));
  const dir = copyRepo();
  try {
    fs.mkdirSync(path.join(dir, 'avatars'));
    fs.writeFileSync(path.join(dir, 'avatars', 'README.md'), 'x');
    assert.deepEqual(build.build({ root: dir }).problems, [], 'CONTROL: the README is allowed');
    fs.writeFileSync(path.join(dir, 'avatars', 'marketing-lead.png'), 'x');
    assert.ok(build.build({ root: dir }).problems.some((p) => /marketing-lead\.png: only/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('published-serial: the committed marker makes a 404 an outage even with no run history', () => {
  const { publishedSerial } = require('../published-serial');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-marker-'));
  try {
    const marker = path.join(dir, 'published');
    assert.deepEqual(publishedSerial('/nonexistent', '404', 0, marker), { ok: true, serial: 0 }, 'CONTROL: no marker, no runs');
    fs.writeFileSync(marker, '');
    assert.equal(publishedSerial('/nonexistent', '404', 0, marker).ok, false);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a role missing its name is reported and left out, and a team file that is not an object is reported', () => {
  const dir = copyRepo();
  try {
    const cos = path.join(dir, 'roles', 'cos', 'role.md');
    fs.writeFileSync(cos, fs.readFileSync(cos, 'utf8').replace(/^name: .*\n/m, 'name:  \n'));
    const team = fs.readdirSync(path.join(dir, 'teams'))[0];
    fs.writeFileSync(path.join(dir, 'teams', team), 'null');
    fs.writeFileSync(path.join(dir, 'settings.json'), '[]');
    const p = build.build({ root: dir }).problems.join('\n');
    assert.match(p, /roles\/cos\/role\.md: name is missing/);
    assert.match(p, new RegExp(`teams/${team.replace('.', '\\.')}: must be a JSON object`));
    assert.match(p, /settings\.json: must be a JSON object/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const t = source.read().teamsSource;
  t.teams[0].members[1].title = '   ';
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /needs a name, title/.test(p)), 'a blank title');
  const u = source.read().teamsSource;
  u.teams[0].project.extra = { nested: true };
  assert.ok(build.build({ teamsSource: u }).problems.some((p) => /exactly a name and goal/.test(p)));
});

test('a CRLF role file gets its own message, and a top-level file or folder that is a link is refused', () => {
  const base = fs.readFileSync(path.join(REPO, 'roles', 'cos', 'role.md'), 'utf8');
  assert.match(source.parseRole('cos', base.replace(/\n/g, '\r\n')).problems[0], /Windows line endings/);
  for (const name of ['groups.json', 'team-groups.json', 'teams']) {
    const dir = copyRepo();
    try {
      fs.rmSync(path.join(dir, name), { recursive: true });
      fs.symlinkSync(path.join(REPO, name), path.join(dir, name));
      assert.ok(build.build({ root: dir }).problems.some((p) => p.startsWith(`${name}: must be a`)), name);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
});

test('the combining grapheme joiner is refused like the other blank characters', () => {
  const r = source.read().rolesSource;
  r.roles[2].who = r.roles[2].who.replace('You ', 'You\u034F ');
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)));
});

test('letters from another script are refused: a right-to-left letter or a lookalike spells something else', () => {
  for (const ch of ['\u05D0', '\u0627', '\u0430', '\u03BF']) {
    const r = source.read().rolesSource;
    r.roles[2].who = r.roles[2].who.replace('You ', `Y${ch}u `);
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
});

test('{{NAME}} is allowed only in role instructions, where Kosmos fills it in', () => {
  const t = source.read().teamsSource;
  t.teams[0].members[1].focus = ['Say hi to {{NAME}} daily.'];
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => /even \{\{NAME\}\}/.test(p)));
  const r = source.read().rolesSource;
  r.roles[0].blurb = 'Helps {{NAME}} plan';
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /template marker other than \{\{NAME\}\} in its instructions/.test(p)));
});

test('a role key in groups.json that is not text is reported, and a linked avatars folder is reported once', () => {
  const dir = copyRepo();
  try {
    const groups = JSON.parse(fs.readFileSync(path.join(dir, 'groups.json'), 'utf8'));
    groups[0].roles.push(1);
    fs.writeFileSync(path.join(dir, 'groups.json'), JSON.stringify(groups));
    assert.ok(build.build({ root: dir }).problems.some((p) => /role key 1 must be/.test(p)));
    fs.writeFileSync(path.join(dir, 'groups.json'), fs.readFileSync(path.join(REPO, 'groups.json')));
    fs.symlinkSync(os.tmpdir(), path.join(dir, 'avatars'));
    assert.equal(build.build({ root: dir }).problems.filter((p) => /avatars\/: must be a folder/.test(p)).length, 1);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('compatibility lookalikes are refused: mathematical, fullwidth and small-capital letters, Roman numerals', () => {
  for (const ch of ['\u{1D5EE}', '\uFF21', '\u1D00', '\u2160', '\u2026']) {
    const r = source.read().rolesSource;
    r.roles[2].who = r.roles[2].who.replace('You ', `Y${ch}u `);
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
});

test('kosmos-builtin-roles.json without its three lists is reported', () => {
  const dir = copyRepo();
  try {
    fs.writeFileSync(path.join(dir, 'kosmos-builtin-roles.json'), JSON.stringify({ roles: ['pm'] }));
    assert.ok(build.build({ root: dir }).problems.some((p) => /must hold "roles" \(menu\), "hidden" and "groups"/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a menu role with no name in kosmos-builtin-roles.json is reported, so the name check cannot miss it (#4555)', () => {
  const dir = copyRepo();
  try {
    const file = path.join(dir, 'kosmos-builtin-roles.json');
    const b = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.ok(!build.build({ root: dir }).problems.some((p) => /"names" must name every menu role/.test(p)), 'CONTROL: the real file names every menu role');
    delete b.names.pm;
    fs.writeFileSync(file, JSON.stringify(b));
    assert.ok(build.build({ root: dir }).problems.some((p) => /"names" must name every menu role/.test(p)));
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a role written for a team lead is refused in a seat that reports to the lead (#4555)', () => {
  const t = source.read().teamsSource;
  assert.deepEqual(build.build({ teamsSource: t }).problems.filter((p) => /written for a team's lead/.test(p)), [], 'CONTROL: no report sits on a lead role');
  const leadRoles = build.build({}).catalogue.roles.filter((r) => r.instructions.join(' ').replace(/\s+/g, ' ').includes('Your team is the agents'));
  assert.ok(leadRoles.length > 0, 'premise: some role is written for a lead');
  const leadRole = leadRoles[0].key;
  const seat = t.teams[0].members.find((m) => m.slot !== 'lead');
  seat.role = leadRole;
  assert.ok(build.build({ teamsSource: t }).problems.some((p) => p.startsWith(`${t.teams[0].key}/${seat.slot}: role ${leadRole} is written for a team's lead`)),
    `premise or check: a report on the lead role ${leadRole} was not refused`);
});

test('a built-in role written for a lead (pm) is refused on a report seat too (#4555)', () => {
  const b = JSON.parse(fs.readFileSync(path.join(REPO, 'kosmos-builtin-roles.json'), 'utf8'));
  assert.ok(b.leadOnly.includes('pm'), 'premise: pm is listed as lead-only');
  const t = source.read().teamsSource;
  assert.deepEqual(build.build({ teamsSource: t }).problems.filter((p) => /role pm is written/.test(p)), [], 'CONTROL: no report sits on pm');
  const seat = t.teams[0].members.find((m) => m.slot !== 'lead');
  seat.role = 'pm';
  assert.ok(build.build({ teamsSource: t }).problems.includes(`${t.teams[0].key}/${seat.slot}: role pm is written for a team's lead, and this seat reports to the lead`));
});

test('two teams with one name are refused, whatever the case (#4555)', () => {
  const t = source.read().teamsSource;
  assert.deepEqual(build.build({ teamsSource: t }).problems.filter((p) => /is already the team/.test(p)), [], 'CONTROL: no two published teams share a name');
  t.teams[1].label = t.teams[0].label.toUpperCase();
  assert.ok(build.build({ teamsSource: t }).problems.includes(`${t.teams[1].key}: the team name ${JSON.stringify(t.teams[1].label)} is already the team ${t.teams[0].key}`));
});

test('every action in the workflows is pinned to a commit, and checkout keeps no token', () => {
  for (const f of fs.readdirSync(path.join(REPO, '.github', 'workflows'))) {
    const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', f), 'utf8');
    const uses = text.match(/uses:\s*\S+/g) || [];
    assert.ok(uses.length > 0, `${f}: premise: it uses actions`);
    for (const u of uses) assert.match(u, /@[0-9a-f]{40}$/, `${f}: ${u} is not pinned to a commit`);
    const checkouts = text.split('actions/checkout@').length - 1;
    assert.equal((text.match(/persist-credentials: false/g) || []).length, checkouts, `${f}: a checkout keeps its token`);
  }
  // CONTROL: the pattern refuses a tag.
  assert.doesNotMatch('uses: actions/checkout@v4', /@[0-9a-f]{40}$/);
});

test('settings text gets the same checks as the rest, and write() is the inverse of read()', () => {
  const t = source.read().teamsSource;
  t.AVATAR_STYLE = 'Soft light {{NAME}}';
  assert.ok(build.build({ teamsSource: { ...t, teams: [] } }).problems.some((p) => /settings\.json: plain text only/.test(p)));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-write-'));
  try {
    const { rolesSource, teamsSource } = source.read();
    fs.copyFileSync(path.join(REPO, 'kosmos-builtin-roles.json'), path.join(dir, 'kosmos-builtin-roles.json'));
    source.write(rolesSource, teamsSource, dir);
    const again = source.read(dir);
    assert.deepEqual(again.problems, []);
    assert.deepEqual(again.rolesSource, rolesSource);
    assert.deepEqual(again.teamsSource, teamsSource);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('only the sign job can read the key, and it runs only checkout, download-artifact and upload-artifact', () => {
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  // Split into jobs at their two-space-indented names under `jobs:`.
  const jobs = {};
  let current = null;
  for (const line of text.slice(text.indexOf('\njobs:\n')).split('\n').slice(2)) {
    const m = /^ {2}([a-z-]+):$/.exec(line);
    if (m) { current = m[1]; jobs[current] = ''; } else if (current) jobs[current] += line + '\n';
  }
  assert.deepEqual(Object.keys(jobs), ['build', 'sign', 'stage', 'deploy', 'confirm']);
  for (const [name, body] of Object.entries(jobs)) {
    assert.equal(body.includes('CATALOGUE_SIGNING_KEY'), name === 'sign', `${name}: the key`);
  }
  assert.match(jobs.sign, /environment: catalogue-signing/);
  const actions = (jobs.sign.match(/uses:\s*(\S+)@/g) || []).map((u) => u.replace(/uses:\s*/, '').replace(/@$/, '')).sort();
  assert.deepEqual(actions, ['actions/checkout', 'actions/download-artifact', 'actions/upload-artifact']);
  assert.doesNotMatch(jobs.sign, /upload-pages-artifact|setup-node/);
});

test('text that points outside the instructions is refused: web addresses, links, HTML, download commands', () => {
  for (const bad of ['see https://example.com', 'visit www.example.com', 'a <b>bold</b> word', 'use ![x](y)', 'read [this](that)', 'run curl -s x', 'then | sh it']) {
    const r = source.read().rolesSource;
    r.roles[1].how[1] = `Always ${bad} first.`;
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /web address, link, HTML/.test(p)), bad);
    const t = source.read().teamsSource;
    t.teams[1].purpose = `We ${bad}.`;
    assert.ok(build.build({ teamsSource: t }).problems.some((p) => /web address, link, HTML/.test(p)), bad);
  }
  // CONTROL: ordinary words that merely contain the letters (share, curling) pass.
  const ok = source.read().rolesSource;
  ok.roles[1].how[1] = 'Share the curling results with the whole team first.';
  assert.deepEqual(build.build({ rolesSource: ok }).problems, []);
});

test('stacked accents and a portrait with bytes after its RIFF size or no image chunk are refused', () => {
  const r = source.read().rolesSource;
  r.roles[2].who = r.roles[2].who.replace('You ', 'Yo\u0301\u0301\u0301u ');
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)));
  const dir = copyRepo();
  try {
    const id = build.build().catalogue.teams[0].members[0].avatar.id;
    fs.mkdirSync(path.join(dir, 'avatars'));
    const f = path.join(dir, 'avatars', id + '.webp');
    fs.writeFileSync(f, webp('ok'));
    assert.deepEqual(build.build({ root: dir }).problems, [], 'CONTROL');
    fs.writeFileSync(f, Buffer.concat([webp('ok'), Buffer.from('<html>')]));
    assert.ok(build.build({ root: dir }).problems.some((p) => /is not a WebP image/.test(p)), 'trailing bytes');
    const noChunk = webp('ok'); noChunk.write('JUNK', 12, 'latin1');
    fs.writeFileSync(f, noChunk);
    assert.ok(build.build({ root: dir }).problems.some((p) => /is not a WebP image/.test(p)), 'no image chunk');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('sign.js signs only a version 2 catalogue with a serial', () => {
  const crypto = require('node:crypto');
  const { run } = require('../sign');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-sign2-'));
  try {
    const pair = crypto.generateKeyPairSync('ed25519');
    const pem = pair.privateKey.export({ type: 'pkcs8', format: 'pem' });
    const pubFile = path.join(dir, 'pub.pem');
    fs.writeFileSync(pubFile, pair.publicKey.export({ type: 'spki', format: 'pem' }));
    for (const [text, why] of [['{"trunc', /not JSON/], [build.build().text, /not a version 2 catalogue/], ['{"version": 2, "serial": 5}', /not a version 2 catalogue/]]) {
      fs.writeFileSync(path.join(dir, 'catalogue.json'), text);
      const r = run({ pem, dist: dir, publicKeyFile: pubFile });
      assert.equal(r.ok, false);
      assert.match(r.message, why);
      assert.equal(fs.existsSync(path.join(dir, 'catalogue.json.sig')), false);
    }
    fs.writeFileSync(path.join(dir, 'catalogue.json'), build.build({ serial: 7 }).text);
    assert.equal(run({ pem, dist: dir, publicKeyFile: pubFile }).ok, true, 'CONTROL');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('no job but sign names a secret or the signing environment, and stage re-checks the hand-off', () => {
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  const parts = text.slice(text.indexOf('\njobs:\n')).split(/\n {2}(?=[a-z-]+:\n)/).slice(1);
  const jobs = Object.fromEntries(parts.map((p) => [p.slice(0, p.indexOf(':')), p]));
  for (const name of ['build', 'stage', 'deploy', 'confirm']) {
    assert.doesNotMatch(jobs[name], /secrets\.|catalogue-signing/, name);
  }
  assert.match(jobs.stage, /node repo\/check-deploy\.js dist/);
  assert.match(jobs.stage, /BUILT_SERIAL: \$\{\{ needs\.build\.outputs\.serial \}\}/);
  assert.ok(jobs.stage.indexOf('check-deploy.js') < jobs.stage.indexOf('upload-pages-artifact'), 'check before upload');
});

// kosmos#10417: deploy-pages looks the github-pages artifact up in the run's artifact list, which
// can lag a fresh upload; a lookup half a second after an upload in the same job missed it twice on
// 2026-12-07. Uploaded by an earlier job, the artifact has always been listed.
test('the Pages artifact is uploaded in one job and deployed in a later one', () => {
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  const parts = text.slice(text.indexOf('\njobs:\n')).split(/\n {2}(?=[a-z-]+:\n)/).slice(1);
  const jobs = Object.fromEntries(parts.map((p) => [p.slice(0, p.indexOf(':')), p]));
  const holding = (re) => Object.keys(jobs).filter((name) => re.test(jobs[name]));
  assert.deepEqual(holding(/uses:\s*actions\/upload-pages-artifact@/), ['stage']);
  assert.deepEqual(holding(/uses:\s*actions\/deploy-pages@/), ['deploy']);
  assert.match(jobs.deploy, /\n {4}needs: stage\n/);
  assert.match(jobs.stage, /\n {4}needs: \[build, sign\]\n/);
  // Only deploy may write to Pages or mint an OIDC token; stage runs a composite action that calls
  // another action by tag, so it holds contents: read and nothing more.
  assert.deepEqual(holding(/pages: write|id-token: write/), ['deploy']);
  // A second deploy-pages runs only when the first failed, so a lookup that misses once is retried.
  assert.equal((jobs.deploy.match(/uses: actions\/deploy-pages@/g) || []).length, 2);
  assert.match(jobs.deploy, /- id: deploy\n {8}continue-on-error: true\n {8}uses: actions\/deploy-pages@/);
  assert.match(jobs.deploy, /- id: deploy-again\n {8}if: steps\.deploy\.outcome == 'failure'\n {8}uses: actions\/deploy-pages@/);
  assert.match(jobs.deploy, /url: \$\{\{ steps\.deploy\.outputs\.page_url \|\| steps\.deploy-again\.outputs\.page_url \}\}/);
  assert.match(jobs.stage, /\n {4}permissions:\n {6}contents: read\n {4}steps:/);
});

test('the sign job runs exactly these commits, re-checks the tip, and signs only its own matching rebuild', () => {
  // A Dependabot update to one of these fails here until someone edits this list on purpose, after
  // reading what the update changes: whatever runs in the sign job can read the key. (This checks
  // publish.yml only, not the actions those actions call; the sign job runs no composite action.)
  const PINNED = [
    'actions/checkout@11d5960a326750d5838078e36cf38b85af677262',
    'actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093',
    'actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02',
  ];
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  const parts = text.slice(text.indexOf('\njobs:\n')).split(/\n {2}(?=[a-z-]+:\n)/).slice(1);
  const jobs = Object.fromEntries(parts.map((p) => [p.slice(0, p.indexOf(':')), p]));
  const used = (jobs.sign.match(/uses:\s*(\S+)/g) || []).map((u) => u.replace(/uses:\s*/, '')).sort();
  assert.deepEqual(used, PINNED);
  for (const name of ['build', 'sign', 'stage', 'deploy']) assert.match(jobs[name], /Refuse anything but the tip of main/, name);
  assert.match(jobs.sign, /CATALOGUE_PREVIOUS_SERIAL=\$\(\(BUILT_SERIAL - 1\)\) node build\.js\n\s+diff -r unsigned dist/);
  assert.ok(jobs.sign.indexOf('diff -r unsigned dist') < jobs.sign.indexOf('node sign.js'), 'compare before signing');
  assert.match(jobs.stage, /check-deploy\.js/);
});

// Same node, so this proves the build is deterministic for one serial; the cross-version guarantee
// is the sign job's own diff against the build job's artifact.
test('a rebuild with the serial handed down (previous = serial - 1) is byte-identical', () => {
  const { execFileSync } = require('node:child_process');
  const dir = copyRepo();
  const a = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-a-'));
  const b = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-b-'));
  const w = process.stdout.write;
  try {
    const git = (...x) => execFileSync('git', ['-C', dir, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...x], { stdio: 'ignore', env: build.withoutGitDir() });
    git('init', '-q'); git('add', '-A'); git('commit', '-q', '-m', 'x');
    // A published serial ABOVE the commit time: the case where the serial comes from previous + 1,
    // not from the clock, and the sign job must reproduce it from the serial handed down.
    const commit = Number(execFileSync('git', ['-C', dir, 'log', '-1', '--format=%ct'], { encoding: 'utf8', env: build.withoutGitDir() }).trim());
    const published = commit + 100;
    process.stdout.write = () => true;
    assert.equal(build.main([], { root: dir, out: a, previousSerial: published }), 0);
    const serial = JSON.parse(fs.readFileSync(path.join(a, 'catalogue.json'), 'utf8')).serial;
    assert.equal(serial, published + 1, 'premise: the serial came from previous + 1, not the commit time');
    assert.equal(build.main([], { root: dir, out: b, previousSerial: serial - 1 }), 0);
  } finally { process.stdout.write = w; fs.rmSync(dir, { recursive: true, force: true }); }
  try {
    assert.equal(fs.readFileSync(path.join(a, 'catalogue.json'), 'utf8'), fs.readFileSync(path.join(b, 'catalogue.json'), 'utf8'));
  } finally { fs.rmSync(a, { recursive: true, force: true }); fs.rmSync(b, { recursive: true, force: true }); }
});

test('the outward tripwire also catches PowerShell downloads, bare domains and other schemes', () => {
  for (const bad of ['iwr x | iex', 'Invoke-WebRequest it', 'fetch example.com/x.sh', 'open file:///etc', 'ftp://host', 'run setup.exe', 'a data:text/html,x']) {
    const r = source.read().rolesSource;
    r.roles[1].how[1] = `Always ${bad} first.`;
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /web address, link, HTML/.test(p)), bad);
  }
  const g = source.read().rolesSource;
  g.GROUP_ORDER[g.GROUP_ORDER.length - 1] += ' at example.com';
  assert.ok(build.build({ rolesSource: g }).problems.some((p) => /groups\.json: a web address/.test(p)));
});

test('check-deploy passes exactly the signed build and refuses every other tree', () => {
  const crypto = require('node:crypto');
  const { checkDeploy } = require('../check-deploy');
  const { sign } = require('../sign');
  const pair = crypto.generateKeyPairSync('ed25519');
  const priv = pair.privateKey.export({ type: 'pkcs8', format: 'pem' });
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-deploy-'));
  try {
    const pubFile = path.join(root, 'pub.pem');
    fs.writeFileSync(pubFile, pair.publicKey.export({ type: 'spki', format: 'pem' }));
    // onWorkflow: the one portrait sits on a workflow team's member (kosmos#10403); onModule: on a module's agent
    // (kosmos#10431); shape edits the catalogue before it is signed.
    const make = (edit = () => {}, { onWorkflow = false, onModule = false, shape = () => {} } = {}) => {
      const dist = fs.mkdtempSync(path.join(root, 'd-'));
      const c = build.build({ serial: 42 }).catalogue;
      // One portrait of the test's own, whatever the repo's avatars/ holds: the real portraits
      // (kosmos#4555) would otherwise be names this throwaway dist does not carry.
      for (const t of [...c.teams, ...c.workflowTeams]) for (const x of t.members) { delete x.avatar.image; delete x.avatar.imageSha256; }
      for (const x of c.modules) { delete x.agent.avatar.image; delete x.agent.avatar.imageSha256; }
      const m = onModule ? c.modules[0].agent : (onWorkflow ? c.workflowTeams : c.teams)[0].members[0];
      fs.mkdirSync(path.join(dist, 'avatars'));
      fs.writeFileSync(path.join(dist, 'avatars', m.avatar.id + '.webp'), webp('face'));
      m.avatar.image = `avatars/${m.avatar.id}.webp`;
      m.avatar.imageSha256 = build.sha256(webp('face'));
      shape(c);
      const text = JSON.stringify(c, null, 2) + '\n';
      fs.writeFileSync(path.join(dist, 'catalogue.json'), text);
      fs.writeFileSync(path.join(dist, 'catalogue.json.sig'), sign(Buffer.from(text), priv) + '\n');
      edit(dist, m);
      return dist;
    };
    const run = (dist, builtSerial = '42') => checkDeploy({ dist, builtSerial, publicKeyFile: pubFile });
    assert.equal(run(make()).ok, true, 'CONTROL: the signed build passes');
    assert.match(run(make(), '41').message, /serial 42 is not the built 41/);
    assert.match(run(make(), '').message, /gave no serial/);
    assert.match(run(make((d) => fs.writeFileSync(path.join(d, 'index.html'), 'x'))).message, /unexpected files \["index\.html"\]/);
    assert.match(run(make((d, m) => fs.writeFileSync(path.join(d, 'avatars', m.avatar.id + '.webp'), webp('other')))).message, /does not match its hash/);
    assert.match(run(make((d, m) => fs.rmSync(path.join(d, 'avatars', m.avatar.id + '.webp')))).message, /is missing or does not match/);
    assert.match(run(make((d) => fs.appendFileSync(path.join(d, 'catalogue.json'), ' '))).message, /signature does not verify/);
    assert.match(run(make((d) => fs.rmSync(path.join(d, 'catalogue.json.sig')))).message, /signature is missing/);
    // kosmos#10403: a workflow team's portrait is checked like any other, and workflowTeams must be a list.
    assert.equal(run(make(() => {}, { onWorkflow: true })).ok, true, 'CONTROL: a portrait on a workflow team passes');
    assert.match(run(make((d, m) => fs.writeFileSync(path.join(d, 'avatars', m.avatar.id + '.webp'), webp('other')), { onWorkflow: true })).message, /does not match its hash/);
    assert.match(run(make(() => {}, { shape: (c) => { c.workflowTeams = {}; } })).message, /workflowTeams is not a list/);
    // kosmos#10431: a module agent's portrait too.
    assert.equal(run(make(() => {}, { onModule: true })).ok, true, 'CONTROL: a portrait on a module agent passes');
    assert.match(run(make((d, m) => fs.writeFileSync(path.join(d, 'avatars', m.avatar.id + '.webp'), webp('other')), { onModule: true })).message, /does not match its hash/);
    assert.match(run(make((d, m) => fs.rmSync(path.join(d, 'avatars', m.avatar.id + '.webp')), { onModule: true })).message, /is missing or does not match/);
    assert.match(run(make(() => {}, { shape: (c) => { c.modules = {}; } })).message, /modules is not a list/);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('the bars that draw like an em dash and the object-replacement character are refused', () => {
  for (const ch of ['\u2015', '\u2E3A', '\u2E3B', '\uFFFC']) {
    const r = source.read().rolesSource;
    r.roles[2].who = r.roles[2].who.replace('You ', `You ${ch} `);
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
});

test('stops and slashes that pass for "." and "/" in an address are refused', () => {
  for (const ch of ['\u3002', '\u2044', '\u2215', '\u29F8']) {
    const r = source.read().rolesSource;
    r.roles[1].how[1] = `Always check evil${ch}example first.`;
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
});

test('the publish workflow names bash for every step, so pipefail applies', () => {
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  assert.match(text, /\ndefaults:\n {2}run:\n {4}shell: bash\n/);
});

test('right-to-left punctuation in the shared script is refused too, and the allowed accents pass', () => {
  for (const ch of ['\u061F', '\u061B', '\u060C', '\u0640', '\u00AD', '\u00D7', '\u0301']) {
    const r = source.read().rolesSource;
    r.roles[2].who = r.roles[2].who.replace('You ', `You${ch} `);
    assert.ok(build.build({ rolesSource: r }).problems.some((p) => /invisible or direction-changing/.test(p)), JSON.stringify(ch));
  }
  const ok = source.read().rolesSource;
  ok.roles[2].who = ok.roles[2].who.replace('You ', 'You (Zo\u00EB\u2019s \u201Cnaïve\u201D café, \u00A35 \u2013 \u20AC6, 20\u00B0) ');
  assert.deepEqual(build.build({ rolesSource: ok }).problems, [], 'CONTROL: the allowed characters pass');
});

test('the sign job runs exactly its four known steps, and the key reaches only node sign.js', () => {
  const text = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  const parts = text.slice(text.indexOf('\njobs:\n')).split(/\n {2}(?=[a-z-]+:\n)/).slice(1);
  const sign = Object.fromEntries(parts.map((p) => [p.slice(0, p.indexOf(':')), p])).sign;
  const steps = sign.slice(sign.indexOf('    steps:\n')).split(/\n {6}- /).slice(1);
  const runs = steps.filter((s) => /(^|\n)\s*run:/.test(s) || /^run:/.test(s));
  assert.equal(runs.length, 3, 'tip check, rebuild-and-compare, sign');
  assert.match(runs[0], /Refuse anything but the tip of main/);
  assert.match(runs[1], /Rebuild and compare/);
  assert.match(runs[2], /^run: node sign\.js\n\s+env:\n\s+CATALOGUE_SIGNING_KEY: \$\{\{ secrets\.CATALOGUE_SIGNING_KEY \}\}\s*$/);
  assert.equal((sign.match(/secrets\./g) || []).length, 1, 'the key is named once, on the sign step');
  assert.doesNotMatch(sign, /\bnpx\b|\bnpm\b|\byarn\b|curl|wget|secrets: inherit/);
});

test('the outward refusal names the fragment that tripped it', () => {
  const r = source.read().rolesSource;
  r.roles[1].how[1] = 'Always check example.com first.';
  assert.ok(build.build({ rolesSource: r }).problems.some((p) => p.includes('("example.com")')));
});

test('published-serial\'s marker is the file named `published` at the top of this repo, the name publish.yml tests', () => {
  // The other marker tests pass their own path; this pins the default main() and the workflow use.
  // It checks the path, not that the file exists: no test's outcome may depend on the marker being
  // committed (that dependence is what failed a publish once). The workflow runs from the repo root.
  assert.equal(require('../published-serial').MARKER, path.join(REPO, 'published'));
  // In the step that reads the published serial, not merely somewhere in the file (a comment).
  const yml = fs.readFileSync(path.join(REPO, '.github', 'workflows', 'publish.yml'), 'utf8');
  const start = yml.indexOf('- name: Read the published serial');
  assert.ok(start >= 0, 'publish.yml has no step named "Read the published serial"');
  const step = yml.slice(start);
  const end = step.indexOf('\n      - ', 1);
  assert.ok(end > 0, 'premise: another step follows it, so its run block has an end');
  const body = step.slice(0, end);
  assert.match(body, /\n\s+if \[ ! -e published \]; then\n/, 'the serial step no longer tests for the marker by this name at the repo root');
  assert.match(body, /node published-serial\.js /, 'premise: this is the step that runs published-serial.js');
});

test('main() uses the marker beside the script: a 404 is the first publish without it, an outage with it', () => {
  // A copy of the script in a folder of its own, so the answer does not depend on this checkout.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-mainmarker-'));
  const w = process.stderr.write;
  const o = process.stdout.write;
  try {
    fs.copyFileSync(path.join(REPO, 'published-serial.js'), path.join(dir, 'published-serial.js'));
    const run = () => { delete require.cache[path.join(dir, 'published-serial.js')]; return require(path.join(dir, 'published-serial.js')).main([path.join(dir, 'absent.json'), '404', '0']); };
    let said = '';
    let out = '';
    process.stderr.write = (t) => { said += t; return true; };
    process.stdout.write = (t) => { out += t; return true; };
    assert.equal(run(), 0, 'no marker: a 404 is the first publish');
    assert.equal(out, '0', 'and it prints the serial floor the workflow passes on: 0');
    fs.writeFileSync(path.join(dir, 'published'), '');
    assert.equal(run(), 1, 'marker committed: a 404 is an outage');
    assert.match(said, /missing \(404\)/, 'refused for the missing catalogue, not for another reason');
  } finally {
    process.stderr.write = w; process.stdout.write = o;
    delete require.cache[path.join(dir, 'published-serial.js')];
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* kosmos#5021: the Choose a team menu is grouped like the role picker, from a group on each team. */
test('#5021: every team carries one of its kind\'s team groups, and the catalogue publishes the headings in order', () => {
  const { catalogue, problems } = build.build();
  assert.deepEqual(problems, []);
  const tg = JSON.parse(fs.readFileSync(path.join(REPO, 'team-groups.json'), 'utf8'));
  assert.deepEqual(catalogue.teamGroups, tg);
  for (const t of catalogue.teams) assert.ok(tg[t.kind].includes(t.group), `${t.key}: ${t.group} is not a ${t.kind} group`);
  for (const k of ['business', 'personal']) for (const g of tg[k]) assert.ok(catalogue.teams.some((t) => t.group === g), `no team under ${g}`);
});

test('#5021: a team with no group, a group of the other kind, a heading no team uses, and a malformed list are refused (CONTROL: the copy passes)', () => {
  const dir = copyRepo();
  try {
    assert.deepEqual(build.build({ root: dir }).problems, [], 'CONTROL: the untouched copy passes');
    const tg = JSON.parse(fs.readFileSync(path.join(dir, 'team-groups.json'), 'utf8'));
    const files = fs.readdirSync(path.join(dir, 'teams')).filter((n) => n.endsWith('.json'));
    const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, 'teams', f), 'utf8'));
    const biz = files.find((f) => read(f).kind === 'business');
    const pers = files.find((f) => read(f).kind === 'personal');
    const a = read(biz); delete a.group; fs.writeFileSync(path.join(dir, 'teams', biz), JSON.stringify(a, null, 2) + '\n');
    const b = read(pers); b.group = tg.business[0]; fs.writeFileSync(path.join(dir, 'teams', pers), JSON.stringify(b, null, 2) + '\n');
    tg.personal.push('Nobody here');
    fs.writeFileSync(path.join(dir, 'team-groups.json'), JSON.stringify(tg));
    const p = build.build({ root: dir }).problems.join('\n');
    assert.match(p, new RegExp(a.key + ": group must be one of team-groups\\.json's business groups \\(got undefined\\)"));
    assert.match(p, new RegExp(b.key + ": group must be one of team-groups\\.json's personal groups"));
    assert.match(p, /no team is in the personal group "Nobody here"/);
    fs.writeFileSync(path.join(dir, 'team-groups.json'), JSON.stringify({ business: tg.business }));
    assert.match(build.build({ root: dir }).problems.join('\n'), /team-groups\.json: must be \{ "business": \[names\], "personal": \[names\] \}/);
    fs.writeFileSync(path.join(dir, 'team-groups.json'), JSON.stringify({ business: [...tg.business, 'Money ' + build.EM_DASHES[0] + ' more'], personal: tg.personal }));
    assert.match(build.build({ root: dir }).problems.join('\n'), /team-groups\.json: plain text only/);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('#5021 (the only guard: the board heads a bad group by its kind rather than refusing): a blank, padded, non-string or list group is refused, each alone (CONTROL: the real group passes)', () => {
  const { teamsSource } = source.read();
  assert.deepEqual(build.build({ teamsSource }).problems, [], 'CONTROL');
  const real = teamsSource.teams[0].group;
  for (const bad of ['', '   ', ' ' + real, real + ' ', real.toUpperCase(), 7, null, [real], { g: real }]) {
    const ts = source.read().teamsSource;
    ts.teams[0].group = bad;
    const p = build.build({ teamsSource: ts }).problems;
    assert.ok(p.some((x) => x.startsWith(ts.teams[0].key + ': group must be one of')), `${JSON.stringify(bad)} got through: ${p.join(' | ')}`);
  }
  const ts = source.read().teamsSource;
  delete ts.teams[0].group;
  assert.ok(build.build({ teamsSource: ts }).problems.some((x) => /group must be one of .*\(got undefined\)/.test(x)), 'a missing group got through');
});

test('#5021: a heading in team-groups.json with a space before or after, or two inside, is refused', () => {
  const { teamsSource } = source.read();
  for (const bad of [' Money', 'Money ', 'Money  and']) {
    const tg = JSON.parse(JSON.stringify(teamsSource.TEAM_GROUPS));
    tg.business.push(bad);
    assert.ok(build.build({ teamsSource, teamGroups: tg }).problems.some((x) => /team-groups\.json: a group name must have no space/.test(x)), JSON.stringify(bad));
  }
});

test('#5021 review 1: a missing team-groups.json is ONE clear problem, not one per team; a duplicate heading across kinds is refused', () => {
  const dir = copyRepo();
  try {
    fs.rmSync(path.join(dir, 'team-groups.json'));
    assert.deepEqual(build.build({ root: dir }).problems, ['team-groups.json: missing']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const { teamsSource } = source.read();
  const tg = JSON.parse(JSON.stringify(teamsSource.TEAM_GROUPS));
  tg.personal.push(tg.business[0]);
  assert.ok(build.build({ teamsSource, teamGroups: tg }).problems.includes('team-groups.json: every group name once, across both kinds'));
});

test('#5021 review 2: a team kind that names an inherited property ("__proto__", "constructor") is reported, not thrown', () => {
  for (const kind of ['__proto__', 'constructor', 'toString']) {
    const { teamsSource } = source.read();
    teamsSource.teams[0].kind = kind;
    let p;
    assert.doesNotThrow(() => { p = build.build({ teamsSource }).problems; }, kind);
    assert.ok(p.includes(teamsSource.teams[0].key + ': kind must be business or personal'), kind + ': ' + p.join(' | '));
  }
});

/* kosmos#10403: the marketplace. Every heading has a look, and a team may carry a workflow block. */
const READY = () => ({ promise: 'Your books closed every month.',
  setup: [{ key: 'ledger', ask: 'Which accounting system do you use?', help: 'Pick the closest.', choices: ['QuickBooks Online', 'Xero', 'Other'] }] });

test('#10403: every team heading has exactly one icon and colour from the fixed lists, published in the catalogue', () => {
  const { catalogue, problems } = build.build();
  assert.deepEqual(problems, []);
  const headings = [...catalogue.teamGroups.business, ...catalogue.teamGroups.personal];
  assert.deepEqual(Object.keys(catalogue.groupLooks).sort(), headings.slice().sort());
  for (const g of headings) {
    assert.ok(build.GROUP_ICONS.includes(catalogue.groupLooks[g].icon), g);
    assert.ok(build.GROUP_COLOURS.includes(catalogue.groupLooks[g].colour), g);
  }
  // kosmos#10406 and #10411: exactly the workflow teams written so far carry one; every other team is unchanged.
  assert.deepEqual(catalogue.workflowTeams.map((t) => t.key).sort(),
    ['accounts-payable', 'ad-campaign-ops', 'billing-reconciliation', 'budget-vs-actual', 'bug-triage', 'cash-and-collections', 'content-calendar', 'contract-redlines', 'deal-desk', 'expense-review', 'family-budget', 'help-desk', 'hiring-pipeline', 'home-paperwork', 'inbox-zero', 'job-search', 'lead-router', 'month-end-close', 'nda-desk', 'new-hire-onboarding', 'on-call-summary', 'payroll-prep', 'pipeline-report', 'policy-answers', 'pricing-and-catalog', 'refund-desk', 'release-notes', 'rfp-and-pitch', 'risk-and-compliance-review', 'sales-lead-generation', 'sales-tax-prep', 'social-replies', 'support-inbox', 'trip-planner', 'vendor-onboarding', 'weekly-ops-report', 'year-end-close'],
    'only the workflow teams written so far carry a workflow');
});

/* kosmos#10403 (Splinter's catalogue hold, 2026-12-07): boards before the marketplace list "teams" as their Create a
   Team menu and ignore other top-level keys, so a workflow team must never be in "teams". */
test('#10403: a team with a workflow is published under workflowTeams only, never in teams', () => {
  const { catalogue, problems } = build.build();
  assert.deepEqual(problems, []);
  assert.equal(catalogue.teams.filter((t) => t.workflow !== undefined).length, 0, 'a workflow team is in "teams", which every older board lists');
  assert.ok(catalogue.workflowTeams.length > 0, 'CONTROL: the sources have workflow teams, so the split is exercised');
  assert.ok(catalogue.workflowTeams.every((t) => t.workflow && typeof t.workflow.promise === 'string'));
  const keys = [...catalogue.teams, ...catalogue.workflowTeams].map((t) => t.key);
  assert.equal(new Set(keys).size, keys.length, 'a key in both lists');
  // A tripwire while Splinter's hold of 12-07 stands: update the number when a plain team is added on purpose.
  assert.equal(catalogue.teams.length, 77, 'the 77 teams every board has listed since 12-03 stay in "teams"');
  // A team given a workflow moves; the same team without one stays.
  const { teamsSource } = source.read();
  const k = teamsSource.teams.find((t) => t.workflow === undefined).key;
  teamsSource.teams.find((t) => t.key === k).workflow = READY();
  const moved = build.build({ teamsSource }).catalogue;
  assert.ok(moved.workflowTeams.some((t) => t.key === k) && !moved.teams.some((t) => t.key === k));
});

test('#10403: a missing look, an unknown heading, a free icon or colour value, and an extra field are refused (CONTROL: the copy passes)', () => {
  const { teamsSource } = source.read();
  const base = teamsSource.GROUP_LOOKS;
  assert.deepEqual(build.build({ teamsSource, groupLooks: base }).problems, [], 'CONTROL');
  const first = teamsSource.TEAM_GROUPS.business[0];
  const cases = [
    [(l) => { delete l[first]; }, /group-looks\.json: "Marketing and sales" needs exactly an icon/],
    [(l) => { l['Nobody here'] = { icon: 'star', colour: 'blue' }; }, /"Nobody here" is not a heading/],
    [(l) => { l[first].icon = 'https://example.test/i.svg'; }, /needs exactly an icon/],
    [(l) => { l[first].colour = '#ff0000'; }, /needs exactly an icon/],
    [(l) => { l[first].image = 'x'; }, /needs exactly an icon/],
    [(l) => { l[first] = 'megaphone'; }, /needs exactly an icon/],
  ];
  for (const [edit, want] of cases) {
    const l = JSON.parse(JSON.stringify(base));
    edit(l);
    const p = build.build({ teamsSource, groupLooks: l }).problems;
    assert.ok(p.some((x) => want.test(x)), `${edit}: ${p.join(' | ')}`);
  }
  for (const bad of [[], 'x', null, 0]) assert.ok(build.build({ teamsSource, groupLooks: bad }).problems.some((x) => /group-looks\.json: must be/.test(x)), JSON.stringify(bad));
  const dir = copyRepo();
  try {
    fs.rmSync(path.join(dir, 'group-looks.json'));
    assert.deepEqual(build.build({ root: dir }).problems, ['group-looks.json: missing']);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('#10403: a well formed workflow block is carried into the entry unchanged, featured or not', () => {
  const { teamsSource } = source.read();
  teamsSource.teams[0].workflow = READY();
  teamsSource.teams[1].workflow = { ...READY(), featured: true };
  const { catalogue, problems } = build.build({ teamsSource });
  assert.deepEqual(problems, []);
  const by = (k) => catalogue.workflowTeams.find((t) => t.key === k);
  assert.deepEqual(by(teamsSource.teams[0].key).workflow, READY());
  assert.deepEqual(by(teamsSource.teams[1].key).workflow, { ...READY(), featured: true });
  // A team without a workflow stays in "teams", unchanged (teams[2] may itself be a workflow team, so pick one that is not).
  const plain = teamsSource.teams.find((t) => t.workflow === undefined).key;
  assert.ok(catalogue.teams.some((t) => t.key === plain && t.workflow === undefined));
  assert.equal(by(plain), undefined);
});

test('#10403: each malformed workflow block is refused alone, and never reaches the entry (CONTROL: READY passes)', () => {
  assert.deepEqual(build.workflowProblems(READY()), [], 'CONTROL');
  const q = (o) => { const m = READY(); Object.assign(m.setup[0], o); return m; };
  const cases = [
    [[], /must be an object/],
    [{ ...READY(), shelf: 'ready' }, /unknown fields shelf/],
    [{ ...READY(), featured: false }, /featured must be true/],
    [{ ...READY(), featured: 'yes' }, /featured must be true/],
    [{ setup: READY().setup }, /promise must be one line/],
    [{ promise: 'x' }, /setup must be a list/],
    [{ ...READY(), promise: ' padded' }, /promise must be one line/],
    [{ ...READY(), promise: 'two\nlines' }, /promise must be one line/],
    [{ ...READY(), promise: 'x'.repeat(201) }, /promise must be one line/],
    [{ ...READY(), setup: [] }, /1 to 60 questions/],
    [{ ...READY(), setup: Array.from({ length: 61 }, (_, i) => ({ key: 'k' + i, ask: 'A?', asked: 'later' })) }, /1 to 60 questions/],
    [q({ key: 'Bad Key' }), /key must be lowercase/],
    [q({ key: 'k'.repeat(65) }), /64 characters at most/],
    [{ ...READY(), setup: [{ key: 'a', ask: 'A?' }, { key: 'a', ask: 'B?' }] }, /key a is used twice/],
    [q({ ask: '' }), /ask must be one line/],
    [q({ help: '' }), /help must be one line/],
    [q({ choices: ['only'] }), /choices must be 2 to 12/],
    [q({ choices: ['Xero', 'xero'] }), /choices must be 2 to 12/],
    [q({ choices: Array.from({ length: 13 }, (_, i) => 'c' + i) }), /choices must be 2 to 12/],
    [q({ run: 'x' }), /unknown fields run/],
  ];
  for (const [m, want] of cases) {
    const p = build.workflowProblems(m);
    assert.ok(p.some((x) => want.test(x)), `${JSON.stringify(m).slice(0, 80)}: ${p.join(' | ')}`);
    const { teamsSource } = source.read();
    teamsSource.teams[0].workflow = m;
    const r = build.build({ teamsSource });
    assert.ok(r.problems.some((x) => x.startsWith(teamsSource.teams[0].key + ': workflow ')), 'not reported by build');
    assert.equal(r.catalogue.workflowTeams.find((t) => t.key === teamsSource.teams[0].key).workflow, undefined, 'a bad block reached the entry');
    assert.ok(!r.catalogue.teams.some((t) => t.key === teamsSource.teams[0].key), 'a team with a refused block reached "teams"');
  }
});

/* kosmos#10405: when a question is asked, whether it may be skipped, its default, the 8-before-Add cap and the
   no-secret rule. Settled with April (format owner) on 12-07. */
test('#10405: asked, optional and default are carried unchanged when well formed (CONTROL: the 60th question passes, the 61st does not)', () => {
  const m = READY();
  m.setup.push({ key: 'close-day', ask: 'Which business day do you close on?', asked: 'later', optional: true, default: '5' });
  m.setup[0].default = 'Xero';
  m.setup[0].asked = 'now';
  m.setup[0].optional = false;
  assert.deepEqual(build.workflowProblems(m), []);
  const { teamsSource } = source.read();
  teamsSource.teams[0].workflow = m;
  const { catalogue, problems } = build.build({ teamsSource });
  assert.deepEqual(problems, []);
  assert.deepEqual(catalogue.workflowTeams.find((t) => t.key === teamsSource.teams[0].key).workflow, m);
  const many = (n) => ({ ...READY(), setup: Array.from({ length: n }, (_, i) => ({ key: 'k' + i, ask: 'A?', asked: 'later' })) });
  assert.deepEqual(build.workflowProblems(many(60)), [], 'CONTROL: 60 questions pass');
  assert.ok(build.workflowProblems(many(61)).some((x) => /1 to 60 questions/.test(x)));
});

test('#10405: at most 8 questions are asked before Add; a question left without asked counts as now (CONTROL: 8 pass)', () => {
  const qs = (now, later) => ({ ...READY(), setup: [
    ...Array.from({ length: now }, (_, i) => ({ key: 'n' + i, ask: 'A?', ...(i % 2 ? { asked: 'now' } : {}) })),
    ...Array.from({ length: later }, (_, i) => ({ key: 'l' + i, ask: 'B?', asked: 'later' })),
  ] });
  assert.deepEqual(build.workflowProblems(qs(8, 30)), [], 'CONTROL');
  assert.ok(build.workflowProblems(qs(9, 0)).some((x) => /asks 9 questions before Add; at most 8/.test(x)));
  assert.ok(build.workflowProblems(qs(9, 30)).some((x) => /asks 9 questions before Add/.test(x)));
});

test('#10405: a malformed asked, optional or default is refused alone and never reaches the entry', () => {
  const q = (o) => { const m = READY(); Object.assign(m.setup[0], o); return m; };
  const cases = [
    [q({ asked: 'soon' }), /asked must be now or later/],
    [q({ asked: 'Now' }), /asked must be now or later/],
    [q({ asked: null }), /asked must be now or later/],
    [q({ optional: 'yes' }), /optional must be true or false/],
    [q({ optional: 1 }), /optional must be true or false/],
    [q({ default: '' }), /default must be one line/],
    [q({ default: 'two\nlines' }), /default must be one line/],
    [q({ default: 5 }), /default must be one line/],
    [q({ default: 'Sage' }), /default must be one of its choices/],
    [q({ default: 'xero' }), /default must be one of its choices/],
  ];
  for (const [m, want] of cases) {
    const p = build.workflowProblems(m);
    assert.ok(p.some((x) => want.test(x)), `${JSON.stringify(m.setup[0])}: ${p.join(' | ')}`);
    const { teamsSource } = source.read();
    teamsSource.teams[0].workflow = m;
    const r = build.build({ teamsSource });
    assert.ok(r.problems.some((x) => x.startsWith(teamsSource.teams[0].key + ': workflow ')), 'not reported by build');
    assert.equal(r.catalogue.workflowTeams.find((t) => t.key === teamsSource.teams[0].key).workflow, undefined, 'a bad block reached the entry');
    assert.ok(!r.catalogue.teams.some((t) => t.key === teamsSource.teams[0].key), 'a team with a refused block reached "teams"');
  }
});

test('#10405: no question asks for a secret, in its ask, help, default or a choice (CONTROL: ordinary words that contain one pass)', () => {
  const ok = ['Which keyboard layout do your clerks use?', 'Who keeps the passbook?', 'Which tokenised feed?', 'Monkeys or donkeys?',
    'How many accounts do you pay from?', 'Which bank do you route payments through?', 'What is your secretary called?', 'Keystone or other?',
    'Who are your key suppliers?', 'What are the key dates in your close?', 'Do you keep trade secrets?', 'Press the Enter key to go on',
    'Which spinner do you use?', 'Who signs in first?', 'How many cards do you issue?',
    'Which login method do your staff use?', 'Do you pin invoices to a project?', 'Which secret-handling policy applies?',
    'Which code do you file it under?', 'What phrase starts your emails?'];
  for (const text of ok) {
    for (const f of ['ask', 'help']) {
      const m = READY(); m.setup[0][f] = text;
      assert.deepEqual(build.workflowProblems(m), [], 'CONTROL ' + f + ': ' + text);
    }
  }
  const bad = ['What is the ERP password?', 'Your Passcode please', 'Paste the client secret', 'Which API key do we use?',
    'Send the access token', 'TOKENS for the feed?', 'Your bank account number', 'The routing number for payments', 'Account Numbers by vendor',
    'Your social security number', 'Which passwords are shared?', 'Which PIN does the card use?', 'Your credit card number',
    'Your SSN', 'Your API credentials', 'Your bank login', 'Pass phrase please', 'The private key file', 'Your license key',
    'Your login details', 'The security code on the card', 'Your one-time code', 'Your seed phrase', 'Your recovery phrase',
    'Your CVV', 'The CVC please', 'Your IBAN', 'Your sort code',
    'Paste your API-key', 'Your private-key', 'Your secret-key', 'Your apikey', 'Your bank-login', 'The client_secret',
    'Your pin number', 'Your card pin', 'Your password_hash', 'Your passcode-1',
    'Your access code', 'Your auth code', 'Your passkey', 'Your OTP', 'Your web login'];
  for (const text of bad) {
    for (const f of ['ask', 'help']) {
      const m = READY(); m.setup[0][f] = text;
      assert.ok(build.workflowProblems(m).some((x) => new RegExp('^setup 1: ' + f + ' asks for a secret').test(x)), f + ': ' + text);
    }
  }
  // A default or a choice is read on the step too.
  const d = READY(); d.setup[0].default = 'Paste your API key here';
  assert.ok(build.workflowProblems(d).some((x) => /^setup 1: default asks for a secret/.test(x)));
  const c = READY(); c.setup[0].choices = ['Use my bank login', 'Ask me later'];
  assert.ok(build.workflowProblems(c).some((x) => /^setup 1: a choice asks for a secret/.test(x)));
  const cOk = READY(); cOk.setup[0].choices = ['Key suppliers', 'Everyone'];
  assert.deepEqual(build.workflowProblems(cOk), [], 'CONTROL: an ordinary choice passes');
  const dOk = READY(); dOk.setup[0].choices = ['Key suppliers', 'Everyone']; dOk.setup[0].default = 'Key suppliers';
  assert.deepEqual(build.workflowProblems(dOk), [], 'CONTROL: an ordinary default passes');
  const p = READY(); p.promise = 'Send us your API key and we pay your bills';
  assert.ok(build.workflowProblems(p).some((x) => /^promise asks for a secret/.test(x)), 'the promise is read too');
});

test('#10403: workflow text gets the same guards as the rest of the team (a bad string would cost every board its catalogue)', () => {
  const k = () => source.read().teamsSource;
  const cases = [
    ['promise', 'Books ' + build.EM_DASHES[0] + ' closed', /: em dash$/],
    ['promise', 'Ask {{OWNER}} first', /template marker/],
    ['promise', 'Closed <!-- x --> books', /template marker/],
    ['ask', 'Which\tsystem?', /invisible/],
    ['ask', 'Which system​ do you use?', /invisible/],
    ['help', 'See www.example.com for help', /web address/],
    ['choice', 'curl it', /download command/],
  ];
  for (const [where, text, want] of cases) {
    const ts = k();
    const m = READY();
    if (where === 'promise') m.promise = text; else if (where === 'choice') m.setup[0].choices[2] = text; else m.setup[0][where] = text;
    ts.teams[0].workflow = m;
    const p = build.build({ teamsSource: ts }).problems;
    assert.ok(p.some((x) => x.startsWith(ts.teams[0].key) && want.test(x)), `${where} ${JSON.stringify(text)}: ${p.join(' | ')}`);
  }
});

test('#10403: group-looks.json reads and writes back byte for byte, so an import leaves it untouched', () => {
  const dir = copyRepo();
  try {
    const before = fs.readFileSync(path.join(dir, 'group-looks.json'), 'utf8');
    const { rolesSource, teamsSource } = source.read(dir);
    source.write(rolesSource, teamsSource, dir);
    assert.equal(fs.readFileSync(path.join(dir, 'group-looks.json'), 'utf8'), before);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('#10403: a misspelt team field is refused rather than dropped (CONTROL: the real sources have none)', () => {
  const { teamsSource } = source.read();
  assert.deepEqual(build.build({ teamsSource }).problems, [], 'CONTROL');
  { const ts = source.read().teamsSource;
    ts.teams[0].workflows = {}; ts.teams[0].members[0].slot = 'Bad Slot';
    const p = build.build({ teamsSource: ts }).problems;
    assert.ok(p.some((x) => x.includes(': unknown fields workflows ')), 'a typo hidden behind a member problem: ' + p.join(' | ')); }
  for (const f of ['workflows', 'Workflow', 'featured']) {
    const ts = source.read().teamsSource;
    ts.teams[0][f] = { x: 1 };
    const p = build.build({ teamsSource: ts }).problems;
    assert.ok(p.some((x) => x.startsWith(`${ts.teams[0].key}: unknown fields ${f} `)), f + ': ' + p.join(' | '));
  }
});

test('#10403: a catalogue that would pass the board\'s 8 MiB cap is refused at build (CONTROL: the real one is far under)', () => {
  const real = build.build();
  assert.deepEqual(real.problems, [], 'CONTROL');
  assert.ok(Buffer.byteLength(real.text) < 2 * 1024 * 1024, 'CONTROL: the real catalogue is small');
  const ts = source.read().teamsSource;
  const long = (c) => c.repeat(200);
  for (const t of ts.teams) {
    // kosmos#10405: a near-largest legal block, 60 questions all asked later (8 asked now is the cap); it only has to pass the cap.
    t.workflow = { promise: long('p'), setup: Array.from({ length: 60 }, (_, i) => ({ key: 'q' + i, ask: long('a'), help: long('h'), asked: 'later',
      choices: Array.from({ length: 12 }, (_, j) => long(String.fromCharCode(98 + j))) })) };
  }
  const r = build.build({ teamsSource: ts });
  assert.ok(r.problems.some((x) => /^catalogue\.json would be \d+ bytes, over 6291456/.test(x)), r.problems.slice(0, 3).join(' | '));
});

test('#10403: a heading named __proto__ keeps its look in the published catalogue', () => {
  const ts = source.read().teamsSource;
  const tg = JSON.parse(JSON.stringify(ts.TEAM_GROUPS));
  tg.business.push('__proto__');
  ts.teams.find((t) => t.kind === 'business').group = '__proto__';
  const looks = JSON.parse(JSON.stringify(ts.GROUP_LOOKS));
  const withProto = JSON.parse('{"__proto__": {"icon": "star", "colour": "blue"}}');
  for (const [k, v] of Object.entries(looks)) withProto[k] = v;
  const r = build.build({ teamsSource: ts, teamGroups: tg, groupLooks: withProto });
  assert.deepEqual(r.problems.filter((x) => /group-looks/.test(x)), []);
  assert.deepEqual(JSON.parse(r.text).groupLooks.__proto__, { icon: 'star', colour: 'blue' });
});

test('#11102: a focus line the marketplace would show as "you" plus a third-person verb is refused (CONTROL: the real sources pass)', () => {
  const RE = /the marketplace page would show/;
  assert.deepEqual(build.build().problems.filter((p) => RE.test(p)), [], 'CONTROL: every real focus line reads well');
  const shown = (l) => build.youVerbProblems([l]).map((x) => `${x.shown}${x.reword ? ' (reword)' : ''}`);
  // An unlisted verb, past any run of adverbs: a list can fix it.
  assert.deepEqual(shown('When the person countersigns, file it.'), ['you countersigns']);
  assert.deepEqual(shown('Until the person always usually countersigns.'), ['you always usually countersigns']);
  assert.deepEqual(shown('Then the person countersigns and the person initials.'), ['you countersigns', 'you initials'], 'every occurrence');
  // The page reads \w+, so a hyphen or an apostrophe cuts the word, and its adverbs need no boundary: only rewording fixes these.
  assert.deepEqual(shown('When the person doesn\'t answer.'), ['you doesn\'t (reword)']);
  assert.deepEqual(shown('The person isn’t around.'), ['you isn’t (reword)']);
  assert.deepEqual(shown('The person logs-in daily.'), ['you logs-in (reword)'], 'the first part is the page\'s word');
  assert.deepEqual(shown('The person co-signs.'), ['you co-signs (reword)']);
  assert.deepEqual(shown('When the person approves-and-sends.'), ['you approve-and-sends (reword)'], 'shown as the page rewrites it');
  assert.deepEqual(shown('Read the person’s notes.'), ['you’s (reword)'], 'the page takes only a straight apostrophe as a possessive');
  assert.deepEqual(shown('The person nevertheless approves.'), ['you nevertheless (reword)']);
  // An adverb the page does not skip is read as the verb, so a listed verb after it is left alone.
  assert.deepEqual(shown('When the person also approves.'), ['you also approves (reword)']);
  assert.deepEqual(shown('The person then signs.'), ['you then signs (reword)']);
  assert.deepEqual(shown('The person thus approves.'), ['you thus approves (reword)'], 'a word in NOT_VERBS does not hide the verb after it');
  assert.deepEqual(shown('The person quickly approves.'), ['you quickly approves (reword)'], 'a word ending in ly is taken as an adverb');
  assert.deepEqual(shown('Sends it to the person who approves it.'), ['you who approves (reword)'], 'a relative clause');
  assert.deepEqual(shown('Sends it to the person, who approves it.'), ['you, who approves (reword)'], 'past a comma');
  assert.deepEqual(shown('The person themselves approves it.'), ['you themselves approves (reword)']);
  assert.deepEqual(shown('The person also always approves.'), ['you also always approves (reword)'], 'past a run of skipped words');
  assert.deepEqual(shown('The person also doesn\'t sign.'), ['you also doesn\'t (reword)'], 'a negative of a listed verb');
  assert.deepEqual(shown('Tells the person, then files it.'), [], 'a comma ends the clause: the agent files');
  assert.deepEqual(shown('Asks the person first, then posts it.'), [], 'a comma after a skipped word ends the clause too');
  assert.deepEqual(shown('Sends it to the person, files the rest.'), [], 'a comma straight before a verb starts a new clause');
  assert.deepEqual(shown('Tells the person that checks failed.'), [], 'after "that" a listed word is taken as a noun');
  assert.deepEqual(shown('The person too approves.'), ['you too approves (reword)']);
  assert.deepEqual(shown('The person also really truly just only then approves.'), ['you also really truly just only then approves (reword)'], 'up to 5 skipped words after the first');
  assert.deepEqual(shown('The person also really truly just only then now approves.'), [], 'past 5, the clause is not followed');
  assert.deepEqual(shown('Tell the person that the files changed.'), [], 'only a listed verb straight after the skipped words counts');
  assert.deepEqual(shown('Tell the person which files changed.'), [], 'after a word that is not an adverb, a listed word is a noun');
  // The page's earlier replacement "and changes nothing" is taken out first, as on the page.
  assert.deepEqual(shown('Waits for the person and changes nothing countersigns.'), ['you countersigns']);
  // What the page shows well passes.
  for (const l of ['The person approves.', 'Ask the person approves, reads and sends.', 'The person is away.', 'The person can\'t.',
    'The person co-owner reviews.', 'Send the person reminders.', 'Give the person this.', 'Ask the person as needed.',
    'Tells the person its status.', 'Give the person access.', 'Show the person progress.', 'Ask the person always.',
    'When the person sometimes, not always, asks.', 'Hand the person nothing.', "Read the person's notes.",
    'Check with the person you name approves.', 'Goes straight to the person approves.', 'Sends the person follow-ups.',
    'Give the person first-class service.', 'Tell the person what changed.']) assert.deepEqual(shown(l), [], l);
  // A word that can be a verb is refused, so the line is reworded.
  assert.deepEqual(shown('When the person questions the price.'), ['you questions']);
  for (const w of ['questions', 'details', 'options', 'updates', 'notes', 'drafts', 'results']) assert.ok(!build.NOT_VERBS.has(w), `${w}: the lint cannot tell this word as a noun from a verb ("the person questions the price"), so a line using it is reworded rather than the word listed`);
  const withLine = (line) => { const ts = source.read().teamsSource; const t = ts.teams[0]; t.members[0].focus = [...t.members[0].focus, line];
    return { at: `${t.key}/${t.members[0].slot}`, p: build.build({ teamsSource: ts }).problems.filter((x) => RE.test(x)) }; };
  const a = withLine('Waits until the person countersigns.');
  assert.equal(a.p.length, 1, 'the team member\'s line is refused');
  assert.equal(a.p[0], `${a.at}: the marketplace page would show "you countersigns": if the word after "you" is a verb, add it with its "you" form to YOU_VERBS in build.js and to MARKET_YOU_VERB in kosmos web/index.html (and raise the count in the YOU_VERBS test); if it is never a verb, add it to NOT_VERBS in build.js; or reword the line`);
  const h = withLine('The person co-signs.');
  assert.equal(h.p[0], `${h.at}: the marketplace page would show "you co-signs": reword the line (or, for a hyphenated word that is never a verb, add it whole to NOT_VERBS in build.js)`);
});

test('#11102: YOU_VERBS is a copy of the marketplace page\'s MARKET_YOU_VERB; a word added to one goes into the other', () => {
  for (const [w, you] of [['approves', 'approve'], ['does', 'do'], ['goes', 'go'], ['is', 'are'], ['has', 'have'], ['was', 'were'], ['replies', 'reply']]) assert.equal(build.YOU_VERBS.get(w), you, w);
  assert.equal(build.YOU_VERBS.size, 43, 'the page\'s list had 43 entries at kosmos#11102 (branch marketfu-11102): change this with the list');
});
