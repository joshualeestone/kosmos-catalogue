'use strict';
/**
 * kosmos#10431: marketplace modules. A module is ONE new agent carrying ONE written skill, added to a project the
 * person picks. modules/<key>/module.json holds its agent, project line and setup; modules/<key>/skill.md is the skill
 * in the role.md format. The build publishes them under "modules", never in "roles" or "teams", so released boards
 * (which read only those) list exactly what they listed before.
 *
 *   node --test test/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const build = require('../build');

const REPO = path.join(__dirname, '..');
delete process.env.CATALOGUE_PREVIOUS_SERIAL;

/** A throwaway copy of the source files, for tests that break a module. */
function copyRepo() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalogue-modules-'));
  for (const f of ['groups.json', 'team-groups.json', 'group-looks.json', 'settings.json', 'kosmos-builtin-roles.json', 'roles', 'teams', 'modules']) {
    fs.cpSync(path.join(REPO, f), path.join(dir, f), { recursive: true });
  }
  return dir;
}
const MOD = (dir) => path.join(dir, 'modules', 'csv-cleaner');
const readMod = (dir) => JSON.parse(fs.readFileSync(path.join(MOD(dir), 'module.json'), 'utf8'));
const writeMod = (dir, m) => fs.writeFileSync(path.join(MOD(dir), 'module.json'), JSON.stringify(m, null, 2) + '\n');
/** The problems of building the copy after `change` edits it; the copy is removed afterwards. */
function problemsAfter(change) {
  const dir = copyRepo();
  try { change(dir); return build.build({ root: dir, portraits: false }).problems.join('\n'); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('the first module is built under "modules", and nowhere a released board reads', () => {
  const c = build.build().catalogue;
  assert.deepEqual(c.modules.map((m) => m.key), ['csv-cleaner', 'invoice-reader', 'receipt-matcher', 'meeting-notes', 'document-translator', 'slide-maker', 'invoice-chaser']);   // in rank order
  const m = c.modules[0];
  assert.equal(m.agent.slot, 'module');
  assert.equal(m.agent.name, 'Matilda');
  assert.equal(m.agent.avatar.id, 'module-csv-cleaner');
  // kosmos#10432: the identity line names the agent's job title, not the skill's product name.
  assert.equal(m.skill.instructions[0], 'You are **{{NAME}}**, a data tidier.');
  assert.ok(m.skill.instructions.includes('## What you never do on your own'));
  assert.ok(m.workflow.setup.length >= 1 && m.workflow.setup.length <= 3);
  assert.equal('caution' in m, false, 'the team caution is about a lead; a module has none');
  // Not a role, not a team, not a workflow team: a released board's role picker and Create a Team are unchanged.
  const keys = new Set([...c.roles.map((r) => r.key), ...c.teams.map((t) => t.key), ...c.workflowTeams.map((t) => t.key)]);
  for (const mod of c.modules) {
    assert.equal(mod.agent.slot, 'module', mod.key);
    assert.equal(mod.agent.avatar.id, 'module-' + mod.key, mod.key);
    assert.equal(keys.has(mod.key), false, mod.key);
    assert.equal(c.roles.some((r) => r.label === mod.label), false, mod.label);
    assert.equal([...c.teams, ...c.workflowTeams].some((t) => t.members.some((x) => x.name === mod.agent.name)), false, mod.agent.name);
    assert.ok(mod.workflow && mod.workflow.setup.length >= 1 && mod.workflow.setup.length <= 3, mod.key + ' setup');
  }
});

test('a module that breaks a rule is refused, each with its own message', () => {
  const cases = [
    ['four setup questions', (d) => { const m = readMod(d); m.workflow.setup.push({ key: 'extra', ask: 'One more?' }); writeMod(d, m); }, /setup must be 1 to 3 questions for a module/],
    ['a featured module', (d) => { const m = readMod(d); m.workflow.featured = true; writeMod(d, m); }, /featured is for teams; a module takes none/],
    ['a question asked later', (d) => { const m = readMod(d); m.workflow.setup[0].asked = 'later'; writeMod(d, m); }, /asks every question before Add/],
    ['an unknown field', (d) => { const m = readMod(d); m.members = []; writeMod(d, m); }, /csv-cleaner: unknown fields members/],
    ['no agent', (d) => { const m = readMod(d); delete m.agent; writeMod(d, m); }, /needs an agent with exactly a name, title, focus/],
    ['an agent field too many', (d) => { const m = readMod(d); m.agent.role = 'x'; writeMod(d, m); }, /needs an agent with exactly/],
    ['a name a team member has', (d) => { const m = readMod(d); m.agent.name = 'Tessa'; writeMod(d, m); }, /suggested name Tessa is used by .* and modules\/csv-cleaner/],
    ['a label a team has', (d) => {
      const t = JSON.parse(fs.readFileSync(path.join(d, 'teams', 'accounting.json'), 'utf8'));
      const m = readMod(d); m.label = t.label; writeMod(d, m);
    }, /is already the team accounting/],
    ['a label a role has', (d) => { const m = readMod(d); m.label = 'Bookkeeper'; writeMod(d, m); }, /is already the role/],
    ['a secret in a question', (d) => { const m = readMod(d); m.workflow.setup[0].ask = 'What is your bank login?'; writeMod(d, m); }, /asks for a secret/],
    ['a link in the purpose', (d) => { const m = readMod(d); m.purpose = 'See https://example.com for more'; writeMod(d, m); }, /a web address, link/],
    ['an em dash in the skill', (d) => {
      const f = path.join(MOD(d), 'skill.md');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('You take a messy', 'You take a messy ' + String.fromCharCode(0x2014) + ' very messy'));
    }, /modules\/csv-cleaner\/skill: em dash/],
    ['a skill with two working rules', (d) => {
      const f = path.join(MOD(d), 'skill.md');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/\n- You keep a separate list[^\n]*/, ''));
    }, /modules\/csv-cleaner\/skill: How you work needs exactly three bullets/],
    ['a skill.md with no front matter', (d) => fs.writeFileSync(path.join(MOD(d), 'skill.md'), 'just text\n'), /modules\/csv-cleaner\/skill\.md: must start with a --- front-matter block/],
    ['a third file in the folder', (d) => fs.writeFileSync(path.join(MOD(d), 'notes.txt'), 'x'), /must hold exactly module\.json and skill\.md/],
    ['a folder not named after the key', (d) => { const m = readMod(d); m.key = 'csv-tidier'; writeMod(d, m); }, /its key is "csv-tidier"; the folder must be named after it/],
    // The module's own fields get the text guards too, not only its skill (review 1).
    ['a hidden character in module.json', (d) => { const m = readMod(d); m.agent.focus[0] += String.fromCharCode(0x200b); writeMod(d, m); }, /modules\/csv-cleaner: an invisible or direction-changing character/],
    ['a marker in the purpose', (d) => { const m = readMod(d); m.purpose = 'Cleans files for {{NAME}}'; writeMod(d, m); }, /modules\/csv-cleaner: a template marker or an HTML comment/],
    ['an HTML comment in the blurb', (d) => { const m = readMod(d); m.blurb = 'Fixes exports <!-- x -->'; writeMod(d, m); }, /modules\/csv-cleaner: a template marker or an HTML comment/],
    ['an em dash in the promise', (d) => { const m = readMod(d); m.workflow.promise += ' ' + String.fromCharCode(0x2014) + ' fast'; writeMod(d, m); }, /modules\/csv-cleaner: em dash/],
    ['a hidden character in the skill', (d) => {
      const f = path.join(MOD(d), 'skill.md');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('You take a messy', 'You take a ' + String.fromCharCode(0xfeff) + 'messy'));
    }, /modules\/csv-cleaner\/skill: an invisible or direction-changing character/],
    ['a caution in the skill', (d) => {
      const f = path.join(MOD(d), 'skill.md');
      const text = fs.readFileSync(f, 'utf8');
      const withCaution = text.replace('\n---\n', '\ncaution: Be careful.\n---\n');   // the line that closes the front matter
      assert.notEqual(withCaution, text, 'premise: the caution line was added');
      fs.writeFileSync(f, withCaution);
    }, /modules\/csv-cleaner\/skill\.md: has a caution line/],
    ['a skill field in module.json', (d) => { const m = readMod(d); m.skill = 'the real skill'; writeMod(d, m); }, /module\.json: has a "skill" field; the skill is skill\.md/],
    ['a marker in the skill', (d) => {
      const f = path.join(MOD(d), 'skill.md');
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('You take a messy', 'You take a {{PROJECT}} messy'));
    }, /modules\/csv-cleaner\/skill: a template marker/],
  ];
  for (const [what, change, want] of cases) assert.match(problemsAfter(change), want, what);
  // Control: the unchanged copy builds with no problem, so each refusal above is the change's.
  assert.equal(problemsAfter(() => {}), '');
});

test('two modules may not share a rank or a name', () => {
  const p = problemsAfter((d) => {
    fs.cpSync(MOD(d), path.join(d, 'modules', 'csv-tidier'), { recursive: true });
    const f = path.join(d, 'modules', 'csv-tidier', 'module.json');
    const m = JSON.parse(fs.readFileSync(f, 'utf8'));
    m.key = 'csv-tidier';
    fs.writeFileSync(f, JSON.stringify(m));
  });
  assert.match(p, /share rank 1/);
  assert.match(p, /the name "CSV Cleaner" is already the module csv-cleaner/);
  assert.match(p, /suggested name Matilda is used by modules\/csv-cleaner and modules\/csv-tidier/);
});

test('with no modules folder the build is the same catalogue with an empty list', () => {
  const dir = copyRepo();
  try {
    fs.rmSync(path.join(dir, 'modules'), { recursive: true });
    const r = build.build({ root: dir, portraits: false });
    assert.deepEqual(r.problems, []);
    assert.deepEqual(r.catalogue.modules, []);
    const withM = build.build({ portraits: false }).catalogue;
    // Whole bodies, not keys: a module may not change a single byte of what released boards read (review 1).
    for (const part of ['roles', 'teams', 'workflowTeams', 'groups', 'teamGroups', 'groupLooks']) {
      assert.equal(JSON.stringify(r.catalogue[part]), JSON.stringify(withM[part]), part);
    }
    assert.ok(withM.modules.length > 0, 'the comparison is against a build that has modules');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

test('a module agent\'s portrait is published and expected like a member\'s', () => {
  const c = build.build({ portraits: false }).catalogue;
  const a = c.modules[0].agent;
  assert.equal(build.portraitImages(c).includes('avatars/module-csv-cleaner.webp'), false, 'CONTROL: none named yet');
  a.avatar.image = 'avatars/module-csv-cleaner.webp';
  assert.ok(build.portraitImages(c).includes('avatars/module-csv-cleaner.webp'), 'main() would copy it');
  // A team member's portrait is still listed (the list widened, it did not move).
  const t = c.teams[0].members[0];
  t.avatar.image = 'avatars/' + t.avatar.id + '.webp';
  assert.ok(build.portraitImages(c).includes(t.avatar.image));
});

test('kosmos#10432: a module agent is introduced by its job title, which is never the module\'s own name', () => {
  const c = build.build().catalogue;
  const notes = c.modules.find((m) => m.key === 'meeting-notes');
  // April's finding 7: built from the skill's name this read "You are **{{NAME}}**, a meeting notes."
  assert.equal(notes.skill.instructions[0], 'You are **{{NAME}}**, a minute taker.');
  for (const m of c.modules) {
    assert.notEqual(m.agent.title.toLowerCase(), m.label.toLowerCase(), `${m.key}: title is the module's name`);
    assert.notEqual(m.agent.title.toLowerCase(), m.skill.label.toLowerCase(), `${m.key}: title is the skill's name`);
    assert.ok(m.skill.instructions[0].includes(m.agent.title.toLowerCase()), `${m.key}: first line names the title`);
  }
  // The build refuses a title that repeats the module's name (finding 8), and accepts the job title (control).
  assert.equal(problemsAfter(() => {}), '', 'control: the shipped modules build clean');
  // Each comparison alone: the module's label (renamed so the skill's no longer matches), then the skill's name
  // (the module relabelled so only skill.md's "CSV Cleaner" matches).
  for (const edit of [(m) => { m.label = 'Tidy Exports'; m.agent.title = 'tidy exports'; }, (m) => { m.label = 'Tidy Exports'; m.agent.title = 'CSV Cleaner'; }]) {
    const p = problemsAfter((dir) => { const m = readMod(dir); edit(m); writeMod(dir, m); });
    assert.equal((p.match(/modules\/csv-cleaner: the agent's title .* is the module's own name/g) || []).length, 1, p);
  }
});

test('kosmos#9738: every module carries its own look, published as exactly an icon and a colour; a missing, bad, shared or heading look is refused', () => {
  const c = build.build().catalogue;
  for (const m of c.modules) assert.deepEqual(Object.keys(m.look || {}).sort(), ['colour', 'icon'], m.key + ' has a look');
  const pairs = c.modules.map((m) => m.look.icon + '/' + m.look.colour);
  assert.equal(new Set(pairs).size, pairs.length, 'no two modules share a look: ' + pairs.join(', '));
  const want = /needs a look with exactly an icon/;
  for (const bad of [undefined, { icon: 'gear' }, { icon: 'gear', colour: 'teal', extra: 1 }, { icon: 'rocket', colour: 'teal' }, { icon: 'gear', colour: 'beige' }, ['gear', 'teal'], 'gear']) {
    const p = problemsAfter((dir) => { const m = readMod(dir); if (bad === undefined) delete m.look; else m.look = bad; writeMod(dir, m); });
    assert.match(p, want, 'refused: ' + JSON.stringify(bad));
  }
  // Refused too: two modules on one look, and a module on a team heading's exact look.
  const setLook = (look) => (dir) => { const m = readMod(dir); m.look = look; writeMod(dir, m); };
  assert.match(problemsAfter(setLook({ icon: 'folder', colour: 'blue' })), /its look folder\/blue is already the module/);
  assert.match(problemsAfter(setLook({ icon: 'coins', colour: 'green' })), /its look coins\/green is the team heading "Money"/);
  // CONTROL: the shipped look builds clean, and the copy's problems say nothing about a look.
  assert.doesNotMatch(problemsAfter(() => {}), want);
  assert.doesNotMatch(problemsAfter(() => {}), /its look .* is (already the module|the team heading)/);
});

test('#11102: a module agent\'s focus line the marketplace cannot turn into "you" is refused (CONTROL: the copy passes)', () => {
  assert.doesNotMatch(problemsAfter(() => {}), /the marketplace page would show/, 'CONTROL: the real modules read well');
  const p = problemsAfter((dir) => { const m = readMod(dir); m.agent.focus.push('Waits until the person countersigns.'); writeMod(dir, m); });
  assert.match(p, /modules\/csv-cleaner: the marketplace page would show "you countersigns": if the word after "you" is a verb/);
});
