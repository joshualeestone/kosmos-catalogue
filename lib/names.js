'use strict';
/**
 * kosmos#9794: the rules a member's suggested name keeps (README, "A team"). names-us.json is a copy of Kosmos's
 * tools/names-us.json: the top 500 female and male U.S. first names and the names never used ("skip").
 */
// How a name sounds, coarsely, so every spelling of one name gets one key: Aiden and Aidan, Kira and Keira, Adeline and
// Adalynn, Steven and Stephen, Sean and Shawn, Rylee and Ryleigh, Ximena and Jimena, Elizabeth and Elisabeth. Every run of vowels becomes one "a",
// so it is coarse on purpose: some different names share a key too (Michael and Michelle, Mia and Maya). That only narrows
// the names a catalogue may use, of which the pool has plenty; a key that splits one name's spellings would let two of
// one name onto a board, which is the failure this exists to stop.
function soundKey(name) {
  let k = name.toLowerCase();
  k = k.replace(/eigh/g, 'ey').replace(/ot$/, 'o');
  k = k.replace(/^x(?=[aeiou])/, 'j').replace(/ph/g, 'f').replace(/qu(?=[ei])/g, 'k').replace(/qu/g, 'kw').replace(/q/g, 'k').replace(/x/g, 'ks');
  k = k.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/^g(?=[eiy])/, 'j').replace(/v/g, 'f').replace(/z/g, 's');
  k = k.replace(/(?!^)h/g, '').replace(/(?!^)w/g, '').replace(/y/g, 'i');
  k = k.replace(/([^aeiou])e$/, '$1');
  k = k.replace(/[aeiou]+/g, 'a');
  k = k.replace(/(.)\1+/g, '$1');
  return k;
}
// The sound a name starts with: Christopher and Kennedy both start with k, Genevieve and Juliette with j.
function firstSound(name) {
  const l = name.toLowerCase();
  if (/^ch[rl]/.test(l)) return 'k';
  if (/^(ch|sh)/.test(l)) return 'ch';
  if (/^ph/.test(l)) return 'f';
  if (/^kn/.test(l)) return 'n';
  if (/^[gj](?=[eiy])|^j/.test(l)) return 'j';
  if (/^c[eiy]/.test(l)) return 's';
  if (/^[ckq]/.test(l)) return 'k';
  if (/^x/.test(l)) return 'z';
  return l[0];
}
const skeleton = (n) => soundKey(n).replace(/a/g, '');
// Two teammates clash: the same first letter or first sound, the same ending (two letters of the key: Riley and Ellie,
// Aylin and Jaylen), or the same consonants (Omar and Amir).
const teamClash = (a, b) => a[0].toLowerCase() === b[0].toLowerCase() || firstSound(a) === firstSound(b)
  || soundKey(a).slice(-2) === soundKey(b).slice(-2) || skeleton(a) === skeleton(b);
// Two names anywhere in the catalogue clash when they are one name however spelled: the same key; or the same consonants
// from the same first sound, which catches a dropped vowel (Mackenzie and Mckenzie, Katherine and Kathryn); or one name
// begins the other, which catches a short form (Alex and Alexander, Theo and Theodore).
const catalogueClash = (a, b) => {
  if (soundKey(a) === soundKey(b)) return true;
  if (skeleton(a) === skeleton(b) && firstSound(a) === firstSound(b)) return true;
  const x = a.toLowerCase(), y = b.toLowerCase();
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  return short.length >= 3 && long.startsWith(short);
};
// A name on the skip list, or another spelling of one (Journee for Journey, Kailani for Kehlani).
const skipped = (name, pool) => pool.skip.some((s) => soundKey(s) === soundKey(name));
module.exports = { soundKey, firstSound, teamClash, catalogueClash, skipped };

/* Every problem with the members' names, as lines; empty when all keep the rules. teams: [{ key, members }]. */
function nameProblems(teams, pool) {
  const female = new Set(pool.female), male = new Set(pool.male);
  const problems = [];
  const all = [];
  for (const t of teams) {
    const names = t.members.map((m) => m.name);
    for (const m of t.members) {
      const p = m.avatar && m.avatar.presentation;
      const ok = p === 'woman' ? female.has(m.name) : p === 'man' ? male.has(m.name) : female.has(m.name) && male.has(m.name);
      if (!ok) problems.push(`${t.key}/${m.slot}: ${m.name} is not a ${p === 'woman' ? 'female' : p === 'man' ? 'male' : 'female and male'} name in names-us.json`);
      if (skipped(m.name, pool)) problems.push(`${t.key}/${m.slot}: ${m.name} is on the skip list, or spells a name on it`);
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
