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
const { soundKey, teamClash, catalogueClash, nameProblems } = require('../lib/names');

const REPO = path.join(__dirname, '..');
const POOL = JSON.parse(fs.readFileSync(path.join(REPO, 'names-us.json'), 'utf8'));
const TEAMS = fs.readdirSync(path.join(REPO, 'teams')).filter((f) => f.endsWith('.json'))
  .map((f) => JSON.parse(fs.readFileSync(path.join(REPO, 'teams', f), 'utf8')));

test('every member\'s name keeps the rules', () => {
  assert.ok(TEAMS.length > 0 && POOL.female.length === 500 && POOL.male.length === 500);
  assert.deepEqual(nameProblems(TEAMS, POOL), []);
});

test('spellings of one name, and rhymes, are caught', () => {
  for (const [a, b] of [['Grayson', 'Greyson'], ['Jackson', 'Jaxson'], ['Layla', 'Leila'], ['Ximena', 'Jimena'], ['Zoe', 'Zoey'], ['Sara', 'Sarah'], ['Reagan', 'Raegan'], ['Rylee', 'Ryleigh'], ['Aaliyah', 'Aliyah']]) {
    assert.ok(catalogueClash(a, b), `${a} and ${b} (${soundKey(a)}, ${soundKey(b)})`);
  }
  for (const [a, b] of [['Camila', 'Khalil'], ['Omar', 'Amir'], ['Ethan', 'Ryan'], ['Riley', 'Ellie'], ['Mia', 'Max']]) assert.ok(teamClash(a, b), `${a} and ${b}`);
  // Controls: different names pass, so the checks above could fail.
  assert.ok(!catalogueClash('Emma', 'Olivia') && !teamClash('Emma', 'Liam') && !teamClash('Noah', 'Grace'));
  // Names one sound apart are different names, so the catalogue may hold both.
  for (const [a, b] of [['Mia', 'Maya'], ['Ava', 'Eva'], ['Ethan', 'Evan'], ['Luna', 'Lena']]) assert.ok(!catalogueClash(a, b), `${a} and ${b}`);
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
