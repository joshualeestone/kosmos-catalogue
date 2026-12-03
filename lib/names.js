'use strict';
/**
 * kosmos#9794: the rules a member's suggested name keeps (README, "A team"). names-us.json is a copy of Kosmos's
 * tools/names-us.json: the top 500 female and male U.S. first names and the names never used ("skip").
 */
// How a name sounds, roughly, so spellings of one name (Grayson, Greyson; Jackson, Jaxon; Layla, Leila; Ximena, Jimena)
// get one key. Not a full phonetic algorithm: enough to keep look-alike and sound-alike names apart.
function soundKey(name) {
  let k = name.toLowerCase();
  k = k.replace(/^x(?=[aeiou])/, 'j').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks');
  k = k.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k');
  k = k.replace(/(?!^)h/g, '');
  k = k.replace(/ey$/, 'i').replace(/(ay|ey|ai|ei)/g, 'e').replace(/y/g, 'i');
  k = k.replace(/(.)\1+/g, '$1');
  k = k.replace(/ie$/, 'i').replace(/([^aeiou])e$/, '$1');
  return k;
}
function oneApart(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}
const firstSound = (n) => { const k = soundKey(n); if (/^(ch|sh)/.test(n.toLowerCase())) return 'ch'; if (/^[ck]/.test(k)) return 'k'; return k[0]; };
const skeleton = (n) => soundKey(n).replace(/[aeiou]/g, '');
// Two teammates clash: same first letter or first sound, the same ending sound (two letters of the key: Riley, Ellie),
// or the same consonants (Omar, Amir).
const teamClash = (a, b) => a[0] === b[0] || firstSound(a) === firstSound(b) || soundKey(a).slice(-2) === soundKey(b).slice(-2) || skeleton(a) === skeleton(b);
// Two names anywhere in the catalogue clash when they sound alike (one key, or one sound apart: Kira, Keira, Kiara).
const catalogueClash = (a, b) => oneApart(soundKey(a), soundKey(b));
module.exports = { soundKey, teamClash, catalogueClash };

/* Every problem with the members' names, as lines; empty when all keep the rules. teams: [{ key, members }]. */
function nameProblems(teams, pool) {
  const female = new Set(pool.female), male = new Set(pool.male), skip = new Set(pool.skip);
  const problems = [];
  const all = [];
  for (const t of teams) {
    const names = t.members.map((m) => m.name);
    for (const m of t.members) {
      const p = m.avatar && m.avatar.presentation;
      const ok = p === 'woman' ? female.has(m.name) : p === 'man' ? male.has(m.name) : female.has(m.name) && male.has(m.name);
      if (!ok) problems.push(`${t.key}/${m.slot}: ${m.name} is not a ${p === 'woman' ? 'female' : p === 'man' ? 'male' : 'female and male'} name in names-us.json`);
      if (skip.has(m.name)) problems.push(`${t.key}/${m.slot}: ${m.name} is on the skip list`);
    }
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      if (teamClash(names[i], names[j])) problems.push(`${t.key}: ${names[i]} and ${names[j]} are too alike for one team`);
    }
    for (const n of names) all.push([n, t.key]);
  }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    if (catalogueClash(all[i][0], all[j][0])) problems.push(`${all[i][0]} (${all[i][1]}) and ${all[j][0]} (${all[j][1]}) sound alike`);
  }
  return problems;
}
module.exports.nameProblems = nameProblems;
