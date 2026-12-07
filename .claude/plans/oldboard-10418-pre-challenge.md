---
pre_challenge: true
method: challenge-loop
branch: oldboard-10418
diff_hash: 4dff9fbe62631fc55b63e8fb304a8046941c77bb06ed018e817a3e6145e3fe68
validation: focused (node --test test/: 154 pass 0 fail at 426235c7c6 after a clean rebase onto main; node build.js --check passes; node tools/old-board.js exits 0 on both engines; the commit before kosmos-catalogue#19, built by its own build.js, is red on both engines naming the three teams)
subdir_audit: n/a
timestamp: 2026-12-07T23:58:31Z
iterations: 7
converged: true
---

## [CHALLENGE-LOOP] Summary

Seven blind rounds, one reviewer at a time, models alternated (sonnet, opus, sonnet, opus, sonnet, opus, sonnet), the
last on the whole branch. Rounds 1 and 2 reviewed a wider check (a content mark per team and role); after round 2 the
PM narrowed the check to differences in kind, and rounds 3 to 7 reviewed the narrowed one. A round started on the
wide version after round 2 was stopped unread when the narrowing arrived. Round 7: no blocker, no warning.

### Iteration 1 (sonnet)

- [BLOCKER] tools/old-board-run.js - the listing left out what a board reads (labels, blurbs, titles, role text), measured green --> FIXED then (a content mark); SUPERSEDED by the PM's narrowing, which makes content out of scope on purpose.
- [WARNING] tools/old-board.js - a cached engine trusted by a marker file --> FIXED: the file tree's hash is pinned in old-boards.json and taken again on every use.
- [WARNING] tools/old-board.js - fetch with no timeout or retry --> FIXED: 180 s timeout, three tries, a pause between.
- [WARNING] tools/old-board.js - two runs sharing the cache race --> FIXED: built in a temporary folder, put in place by one rename.
- [WARNING] tools/old-board.js - --write recorded a refused catalogue as normal --> FIXED: a refusal is always red and never written.
- [WARNING] test/old-board.test.js - the declared-is-green half was a tautology --> FIXED: written to a folder and read back by check().
- [WARNING] test/old-board.test.js - only the team-appears arm was covered --> FIXED: tests for the host, the hash, the cache, the engine that cannot run.
- [NIT] order reported only with no other difference; the child inherited the environment; base not validated --> FIXED.

### Iteration 2 (opus)

- [WARNING] member focus, portrait hash and role order unseen by the mark --> SUPERSEDED by the narrowing (content and order are out of scope).
- [WARNING] tools/old-board.js - a refusal's real reason was lost --> FIXED: the engine's error output is kept and quoted.
- [WARNING] publish.yml - every publish needed two 60 MB downloads --> FIXED: the cache step there too, safe because of the pinned tree hash.
- [WARNING] tools/old-board.js - the marker inside the cache vouched for itself (measured) --> FIXED: the hash comes from the repository.
- [WARNING] nothing notices a stale newest pin --> ACCEPTED: named in the README and plan; a check that goes red at every promote would block unrelated work.
- [WARNING] burden: most content changes red until --write --> raised with the PM, who narrowed the check.
- [NIT] untested version checks, pins validation, retry; --write half-written; README claims --> FIXED.

### Iteration 3 (sonnet, the narrowed check)

- [WARNING] tools/old-board-run.js - a listed team with a member whose role no engine has stayed green (measured) --> FIXED: each engine's own memberProblem is asked for every listed team; such a team is red and cannot be declared.
- [WARNING] nothing has run on Linux --> ACCEPTED: the pull request's first run is the measurement; archives hold no links, only ASCII names.
- [NIT] all-or-none write untested; "keys and headings only" not exact; comments --> FIXED.
- [NIT] a catalogue role whose key is a release's built-in reads as appearing --> ACCEPTED: named in the plan as a possible false red.

### Iteration 4 (opus)

- [WARNING] test/old-board.test.js - the all-or-none test never reached its state (measured mutant survived) --> FIXED: the real cache serves the first engine, the last cannot be fetched.
- [WARNING] tools/old-board.js - replacing a bad cached folder was untested (measured) --> FIXED: a tampered copy is fetched again and replaced, asserted.
- [WARNING] tools/old-board-run.js - an engine with no memberProblem skipped arm 3 --> FIXED: it stops the check.
- [NIT] the cannot-be-made message sent the author to --write; --tree unvalidated; no pause between tries; header text --> FIXED.
- [NIT] only app/ is hashed, not its siblings in the cache folder --> ACCEPTED: nothing outside app/ is loaded (measured by the reviewer).

### Iteration 5 (sonnet)

- [WARNING] no test for a place missing on one side --> FIXED: three assertions.
- [WARNING] the 408 and 429 retry was unguarded (measured) --> FIXED: four statuses asserted.
- [WARNING] guidance lines untested, and the mixed case --> FIXED.
- [NIT] a mistyped flag ran the check; the runner did not exit after answering; the unmakeable report skipped with no shown file --> FIXED.
- [NIT] actions/cache saves only on a green job --> ACCEPTED: a red pull request downloads again; correct, only slower.

### Iteration 6 (opus)

- Verdict: mergeable as it stands.
- [WARNING] tools/old-board-run.js - an exit straight after a write to a pipe cuts the line at 64 KB on macOS (measured; latent at 4.5 times today's size) --> FIXED: fs.writeSync in a loop, with a 5000-team test that fails on the old write (mutant run by me).
- [NIT] a bad flag in second position untested; the missing-file message still named --write beside a team that cannot be made --> FIXED.
- [NIT] the write-outside-the-run-folder guard and the answered-as-another-version check have no test --> ACCEPTED: both are belt over the scrubbed environment and the pinned tree.

### Iteration 7 (sonnet, whole branch)

- No blocker and no warning found. Verdict: mergeable as it stands. Both mutants tried were caught.
- [NIT] tools/old-board-run.js - a write error other than EAGAIN reaches the catch, which writes again --> ACCEPTED: only when the parent has gone; loud either way.
- [NIT] tools/old-board.js - an engine printing a partial line to stdout would glue it to the answer --> ACCEPTED: fails red, never passes; neither pinned engine prints to stdout.
- No code changed after this round.
- Rebased onto main after this round (main gained five workflow teams): range-diff shows every commit equal, no line changed; the check is green on both engines against that main.
