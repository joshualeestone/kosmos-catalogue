'use strict';
/**
 * kosmos#9794: every suggested name comes from the top 500 U.S. first names, matches the portrait, and keeps the
 * README's rules (lib/names.js).
 *
 *   node --test test/
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { soundKey, teamClash, catalogueClash, skipped, nameProblems } = require('../lib/names');

const REPO = path.join(__dirname, '..');
const POOL = JSON.parse(fs.readFileSync(path.join(REPO, 'names-us.json'), 'utf8'));
const TEAMS = fs.readdirSync(path.join(REPO, 'teams')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(REPO, 'teams', f), 'utf8')))
  /* kosmos#10431: a module's one agent keeps the same rules, as a team of one (its name is checked across the whole
     catalogue, and against its own presentation). */
  .concat(fs.readdirSync(path.join(REPO, 'modules')).filter((k) => !k.startsWith('.')).map((k) => {
    const m = JSON.parse(fs.readFileSync(path.join(REPO, 'modules', k, 'module.json'), 'utf8'));
    return { key: 'modules/' + k, members: [{ slot: 'module', name: m.agent.name, avatar: m.agent.avatar }] };
  }));

test('every member\'s name keeps the rules', () => {
  assert.ok(TEAMS.length > 0 && POOL.female.length === 500 && POOL.male.length === 500);
  // Deliberately red with no module: it proves the line above checked a module agent, not nothing.
  assert.ok(TEAMS.some((t) => t.key.startsWith('modules/')), 'no module agent was read, so modules are not checked');
  assert.deepEqual(nameProblems(TEAMS, POOL), []);
});

test('spellings of one name, and rhymes, are caught', () => {
  for (const [a, b] of [['Grayson', 'Greyson'], ['Jackson', 'Jaxson'], ['Layla', 'Leila'], ['Ximena', 'Jimena'], ['Zoe', 'Zoey'], ['Sara', 'Sarah'], ['Reagan', 'Raegan'], ['Rylee', 'Ryleigh'], ['Aaliyah', 'Aliyah'],
    ['Aiden', 'Aidan'], ['Kira', 'Keira'], ['Adeline', 'Adalynn'], ['Kayden', 'Caden'], ['Hailey', 'Haley'], ['Steven', 'Stephen'],
    ['Sean', 'Shawn'], ['Emily', 'Emely'], ['Vivian', 'Vivienne'], ['Quinn', 'Kwinn'], ['Gemma', 'Jemma'],
    // A dropped vowel or a short form is still one name.
    ['Mackenzie', 'Mckenzie'], ['Katherine', 'Kathryn'], ['Elizabeth', 'Elisabeth'], ['Ezekiel', 'Ezequiel'], ['Margot', 'Margo'],
    ['Josephine', 'Josefina'], ['Eduardo', 'Edwardo'], ['Xander', 'Zander'], ['Enrique', 'Enrike'], ['Qamar', 'Kamar']]) {
    assert.ok(catalogueClash(a, b), `${a} and ${b} (${soundKey(a)}, ${soundKey(b)})`);
  }
  for (const [a, b] of [['Camila', 'Khalil'], ['Omar', 'Amir'], ['Ethan', 'Ryan'], ['Riley', 'Ellie'], ['Mia', 'Max'], ['Aylin', 'Jaylen'],
    ['Christopher', 'Kennedy'], ['Genevieve', 'Juliette'], ['Cecilia', 'Camila'],
    ['Cecilia', 'Carter'],
    // Each of these pairs only one rule catches: the first sound (Chr, Ph, Kn, soft C, X) or the same consonants.
    ['Chloe', 'Kendra'], ['Phoebe', 'Fiona'], ['Knox', 'Nora'], ['Celia', 'Sadie'], ['Xander', 'Zara'], ['Gina', 'Jenna'], ['Sharon', 'Charlotte'], ['Wren', 'Riley'], ['Ximena', 'Jordan'],
    ['Amari', 'Omar']]) assert.ok(teamClash(a, b), `${a} and ${b}`);   // Cecilia and Carter: only the first letter (an s sound against a k)
  // A spelling of a skipped name is skipped too.
  for (const n of ['Journee', 'Kailani', 'Vivian']) assert.ok(skipped(n, POOL), n);
  assert.ok(!skipped('Emma', POOL));
  // Controls: different names pass, so the checks above could fail.
  assert.ok(!catalogueClash('Emma', 'Olivia') && !teamClash('Emma', 'Liam') && !teamClash('Noah', 'Grace'));
  // Different names keep different keys (the key is coarse, so some near names share one; these must not).
  for (const [a, b] of [['Emma', 'Olivia'], ['Liam', 'Noah'], ['Grace', 'Sophia'], ['Ethan', 'Evan'], ['Harper', 'Hazel'],
    // A short form or another language's form is a different name.
    ['Kate', 'Katherine'], ['Alex', 'Alexander'], ['Alejandro', 'Alexander'], ['Xavier', 'Javier']]) assert.ok(!catalogueClash(a, b), `${a} and ${b}`);
});

test('a team breaking each rule is reported', () => {
  const m = (slot, name, presentation) => ({ slot, name, avatar: { presentation } });
  const bad = [
    { key: 'a', members: [m('lead', 'Liam', 'woman'), m('x', 'Kenji', 'man'), m('y', 'King', 'man'), m('z', 'Emma', 'woman'), m('w', 'Ella', 'woman')] },
    { key: 'b', members: [m('lead', 'Grace', 'woman'), m('x', 'Olivia', 'woman')] },
    { key: 'c', members: [m('lead', 'Grayce', 'woman'), m('x', 'Grace', 'woman')] },
    { key: 'd', members: [m('lead', 'Riley', 'nonbinary person'), m('x', 'Emma', 'nonbinary person')] },
  ];
  const p = nameProblems(bad, POOL).join('\n');
  assert.match(p, /a\/lead: Liam is not a female name/);
  assert.match(p, /a\/x: Kenji is not a male name/);
  assert.match(p, /a\/y: King is on the skip list/);
  assert.match(p, /a: Emma and Ella are too alike/);
  assert.match(p, /Grace \(b\) and Grace \(c\) sound alike/, 'the same name in two teams');
  assert.match(p, /d\/x: Emma is not a female and male name/, 'a nonbinary portrait needs a name on both lists');
  assert.doesNotMatch(p, /d\/lead/, 'Riley is on both');
  assert.doesNotMatch(p, /Olivia/);
});
