---
pre_challenge: true
method: challenge-loop
branch: apteams-10406
diff_hash: 21bea67f778eb04f682b14614f40382e253c3474b151370e29b3a590e9f18ffa
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T21:42:10Z
iterations: 7
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 7
**Converged:** Yes (round 7: no findings, Ship yes)
**Total findings:** 28 actionable (0 BLOCKERs), all fixed; 1 accepted (portrait skip, agreed by April and Splinter, #10407)

Every round was a fresh blind reviewer on the WHOLE branch, nothing pre-cleared. Models alternated.

| Round | Model | Findings | Fixed in |
|---|---|---|---|
| 1 | sonnet | 6 + portrait skip (accepted): invented counts and timing, sales scoring and disqualifiers unowned, tripwire filtered by the catalogue | d0343e6 |
| 2 | opus | optional questions with no no-answer line; disqualifiers and duplicate rule asked too late; currency and discounts unowned; plan base stale | 97815fb |
| 3 | sonnet | 6 later questions with no until-answered behaviour (one more found by my sweep of the class); fiscal year end unused; threshold implied small invoices skip approval | d0f25bd |
| 4 | opus | 5 setup answers no member used; one-accountant contradiction; missing-list behaviour; focus lines over 200 | 73db193 |
| 5 | sonnet | signal window and currency answers unapplied; scoring line against its help | 651781e |
| 6 | opus | currency hold before the list is given; contact service against "never signs in" | 99d74da |
| 7 | sonnet | none | - |

**Controls run:** tripwire with one team dropped from the list went red; an empty awaiting-portrait .webp went red; un-marking one question gave "asks 9 questions before Add".
**Tests:** catalogue 131/131, build --check ok (154 roles, 80 teams, 370 members).
**Trials:** all three teams run on a sandboxed board, kosmos#10406 comments 7495870916, 7495995863, 7496222757.
