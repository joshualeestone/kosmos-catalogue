---
pre_challenge: true
method: challenge-loop
branch: cashnum-10411
diff_hash: 9e5d6466fca14e2d7d3a84c4eb9bc630a0331a4e49bf7d7746f411a3215642a0
validation: passed (node --test test/ 165 of 165; tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list 77 teams; focus-guard on all four files; Cash and Collections rerun on the real scanned statement with the new line repeated no account number and met every other key item)
subdir_audit: passed
timestamp: 2026-12-08T04:46:55Z
iterations: 2
converged: true
---

## [CHALLENGE-LOOP] Summary

Two blind rounds on the whole diff and the four whole team files, nothing pre-cleared.

| Round | Model | Findings | Outcome |
|---|---|---|---|
| 1 | Opus | WARNING grammar ("a last four digits is"); WARNING reminders lose the business's own payment details; NIT fold into an existing line; NIT "account" in Year-End's adjustments line | grammar fixed; the rest declined with reasons in the plan |
| 2 | Sonnet | no BLOCKER; WARNING Year-End contractor tax ID could be read as unsayable; NIT sales tax permit number | declined: "missing" or "on file" repeats no number, as the Year-End real-file rerun showed; masking a permit number is the safe direction |

No BLOCKER in either round. The rule the change adds was tried on the Cash and Collections real-file rerun before this PR (kosmos#10411).

### Round 1 findings in full (Opus)
- WARNING, all four files: "a last four digits is enough" mixes a singular article and verb with a plural noun. Fixed to "the last four digits are enough" in 29a2318b63.
- WARNING, cash-and-collections.json, writer: if an invoice showed the business's own receiving account, the old wording let the writer copy it into a reminder. Declined: the reminders already write "unknown" where payment details go, both real-file reruns did so, and the person sends every draft.
- NIT: siblings fold the rule into an existing line. Declined: one identical line per member is easier to check.
- NIT, year-end-close.json, adjustments: "with account" means a ledger account. Left as served; "bank account ... number" is specific.

### Round 2 findings in full (Sonnet)
- No contradiction with any other instruction, and no duty made impossible: matching, tie-outs and totals work from invoice numbers, amounts, dates, names and statement identity.
- WARNING, year-end-close.json, contractors: could be read as never surfacing tax IDs. Declined: listing a tax ID as missing or on file repeats no number, as the Year-End real-file rerun did with the new rule's siblings in place.
- NIT, year-end-close.json, sales tax: a permit number is not named. Declined: agents masking it is the safe direction.
