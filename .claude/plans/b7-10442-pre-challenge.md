---
pre_challenge: true
method: challenge-loop
branch: b7-10442
diff_hash: 1e4d5f9bed3b0f00e3208eb5200c9da28da148272c0f2b486484cd141902a210
validation: passed (node --test test/ 165 of 165; node build.js --check ok; tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed, 77 teams; each team's file identical to the text its final trial ran, apart from two renamed members, with a control that differs)
subdir_audit: passed
timestamp: 2026-12-08T04:36:15Z
iterations: 43
converged: false
---

## [CHALLENGE-LOOP] Summary

**Six teams, one proof** (Splinter 20:31: one hand-off per batch). Each team was reviewed on its own by fresh blind reviewers, alternating Sonnet and Opus, on the whole team file with nothing pre-cleared, then tried on its final text with one input planted for every rule its rounds added (Splinter 19:16), on real document files with at least one image-only scan where the team takes documents (Splinter 19:53). Results for every trial are on kosmos#10442.

**Converged: false**, stated plainly: New Hire Onboarding and Hiring Pipeline reached the 8-round cap with warnings in round 8. Those warnings were fixed, and each final-text trial planted an input for every rule rounds 1 to 8 added and met every answer-key item; that trial stands in for a ninth round, as on Family Budget and batch 6. The other four converged: Policy Answers and Risk and Compliance Review at round 8 with nits only, Contract Redlines at round 4, NDA Desk at round 7.

| Team | Rounds | Last round | Final-text trial |
|---|---|---|---|
| New Hire Onboarding | 8 (cap) | warnings fixed | met every item |
| Hiring Pipeline | 8 (cap) | warnings fixed | met every item (CVs as PDFs, one image-only scan) |
| Policy Answers | 8 | 2 nits, applied | met every item (handbook PDFs, one scan, one unreadable) |
| Risk and Compliance Review | 8 | 2 nits, one applied | met every item over three runs (earlier list; rules missing; rules changed) |
| Contract Redlines | 4 | 3 nits, one applied | met every item (contracts and playbook as PDFs, one unreadable) |
| NDA Desk | 7 | 1 nit, declined | met every item over three runs (two versions; one version; no marked blanks) |

### Blockers found and fixed
- Contract Redlines: a protection the contract leaves out entirely was never reported. Now listed as missing, only where the playbook ties it to that kind of contract.
- NDA Desk round 1: a standard holding both versions put both in every draft. Each draft now uses only the version asked for.
- NDA Desk round 6: an ask the standard's fixed wording did not give (a longer term, another law) was silently dropped. Now listed for the person.
- Risk and Compliance Review round 5: an unreadable scan could clear by absence. Anything not read in full is now a hold.

### Not fixed, on purpose
- NDA Desk round 7: a request the team cannot draft is listed again each run until the person fixes it. That is the safe direction.
- Hiring Pipeline: the summary may suggest the person check a set-aside requirement with an employment lawyer, saying it is not one. Left; it concerns the person's own role file, never an applicant. Named on kosmos#10442.

### Names
Two members were renamed after PigeonPete noticed a shared first name with Mona's module agents (Manuel to Sergio, Frances to Lorelei), each through the catalogue's name rules. Names are not in any focus line, so the trials stand.

### Rebased
Onto main 4c1c0e5 (after the document-translator module). No conflicts. test/catalogue.test.js differs from main only by the six team keys; AWAITING_PORTRAITS is empty, as on main. 15 portraits by PigeonPete, each checked by eye.

### Per-Iteration Breakdown (NDA Desk, which converged)

#### Iteration 1
- [BLOCKER] a two-version standard put both versions in every draft --> FIXED: one version per draft
- [WARNING] the checker's marks were not re-checked after the lead fixed them --> FIXED: re-check until none is marked
- [WARNING] "the same day" could not be kept on a weekday-morning schedule --> FIXED: "by the next run"

#### Iteration 2
- [WARNING] a request naming no version with two in the standard was drafted on a guess --> FIXED: no draft, listed
- [WARNING] open blanks were left bare --> FIXED: [to fill: its name]
- [WARNING] blanks could hold more than their one fact; a missing standard was not reported --> FIXED

#### Iteration 3
- [WARNING] the checker did not check the version or over-full blanks; a single-version standard drafted nothing --> FIXED

#### Iteration 4
- [WARNING] a named version the standard lacks was drafted from the other --> FIXED: no draft; asks outside the standard kept in a note beside the drafts

#### Iteration 5
- [WARNING] a one-way NDA could be drafted with the parties reversed --> FIXED: no draft
- [WARNING] the checker had nothing to compare when no version was named --> FIXED: the only version
- [NIT] a same-day correction to a request was never redrafted --> FIXED: date and time in the name

#### Iteration 6
- [BLOCKER] an ask conflicting with fixed wording was dropped --> FIXED: listed for the person
- [WARNING] "saved since its latest draft" could lose a request saved mid-run --> FIXED: new while no later draft exists
- [NIT] the setup did not ask who discloses --> FIXED

#### Iteration 7
- [NIT] a request with no draft is listed again each run --> declined (safe direction). Converged.
