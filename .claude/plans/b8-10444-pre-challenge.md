---
pre_challenge: true
method: challenge-loop
branch: b8-10444
diff_hash: 16b3a5fbff34b553f3b80866d64995c347788400798a1e059f0b544678110f8d
validation: passed (node --test test/ 165 of 165; node build.js --check ok; tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed, 77 teams; each team's file identical to the text its final trial ran, with a control that differs)
subdir_audit: passed
timestamp: 2026-12-08T05:27:44Z
iterations: 24
converged: false
---

## [CHALLENGE-LOOP] Summary

**Three teams, one proof** (Splinter 20:31: one hand-off per batch). Each team was reviewed on its own by fresh blind reviewers, alternating Sonnet and Opus, on the whole team file with nothing pre-cleared, then tried on its final text with one input planted for every rule its rounds added (Splinter 19:16). Results for every trial are on kosmos#10444.

**Converged: false**, stated plainly: all three reached the 8-round cap with warnings in round 8. Those warnings were fixed, and each final-text trial planted an input for every rule rounds 1 to 8 added; that trial stands in for a ninth round, as on earlier batches.

| Team | Rounds | Last round | Final-text trial |
|---|---|---|---|
| Release Notes | 8 (cap) | 2 warnings fixed, 1 nit declined | met every item (rerun with the reader's check pass) |
| Bug Triage | 8 (cap) | 2 warnings fixed, 2 nits declined | met every item |
| On-call Summary | 8 (cap) | 2 warnings and 1 nit fixed, 2 nits declined | met the key over two runs; one soft spot named on kosmos#10444 |

**Trial harness:** the first Release Notes final run showed the three-turn harness never lets the reader check the lead's draft, which these teams' rules require. All three final trials then ran on a harness with a check pass (lead, reader, lead drafts, reader checks, lead final).

### Blockers found and fixed
- Release Notes round 1: an open or never-done ticket could be written up as shipped. Now only changes the files show shipped.
- On-call Summary round 5: the reader was never told it may not change, move or delete the person's files. Now it is.

### Not fixed, on purpose
- On-call Summary final run A: with two needs-you items, the brief filled its other top lines, and one line carried another service's failed deploy beside an allowed event. Named as this batch's least-trusted trial on kosmos#10444.
- Release Notes round 8: a security fix the reader marks unclear for another reason; left to the existing unclear rule.
- Bug Triage round 8: the label line does not point to its two exceptions; the exception lines are explicit.

### Rebased
Onto main a431cacd06. No conflicts. test/catalogue.test.js differs from main only by the three team keys; AWAITING_PORTRAITS is empty, as on main. Six portraits by PigeonPete, each checked by eye.

### Per-Iteration Breakdown (On-call Summary)

#### Iteration 1
- [WARNING] more than five needs-you items had no rule --> FIXED: a how-many-more line
- [WARNING] an alert that cleared and refired could read as cleared --> FIXED: the latest entry decides
- [WARNING] UTC alerts beside Central reading --> FIXED: converted before finding gaps
- [WARNING] what a file covers was undefined; an empty folder had no rule --> FIXED

#### Iteration 2
- [WARNING] the sixth line broke the five-line promise --> FIXED: four plus a how-many-more line
- [WARNING] a still-open earlier alert could be dropped on a no-files morning --> FIXED
- [NIT] where the brief folder lives --> FIXED: beside the night folder

#### Iteration 3
- [WARNING] a saved-late alert still firing could be pushed down --> FIXED
- [WARNING] a no-files morning did not say gap --> FIXED
- [NIT] zoneless times and gaps --> FIXED

#### Iteration 4
- [WARNING] zoneless times turned real events into gaps --> FIXED: listed, covering no hours
- [WARNING] internal hosts with no replacement --> FIXED: written as withheld
- [NIT] a failed deploy later put right still needed the person --> FIXED

#### Iteration 5
- [BLOCKER] the reader could change the person's files --> FIXED
- [WARNING] other-service events outranked the person's own --> FIXED: the needs-you rule decides
- [WARNING] one unreadable file made a whole-night gap --> FIXED: only when all are unreadable

#### Iteration 6
- [WARNING] an event naming no service --> FIXED: counts as the setup service
- [WARNING] a gap line pushed out by a pile-up --> FIXED: always line 1
- [NIT] status unknown undefined for the reader --> FIXED

#### Iteration 7
- [WARNING] gap line plus pile-up made six lines --> FIXED
- [WARNING] every old night's file marked saved late --> FIXED: only files saved since the last brief

#### Iteration 8
- [WARNING] a second ask for the same night called a covered night a gap --> FIXED: only uncovered hours are gaps
- [WARNING] a custom needs-you list silently drops the defaults --> FIXED: the help says so
- [NIT] the help said the team reads only the night files --> FIXED: plus its own earlier briefs
- [NIT] urgency order; a drafted next step's place --> declined (cap); the final trial stands in
