---
pre_challenge: true
method: challenge-loop
branch: modreceipt-10435
diff_hash: 9440e990c4e1c2b1499da449e30c9b6998b068f70a1bf92f1708e2d0a3d423dd
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T02:56:31Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8, the cap. Every round was a fresh blind reviewer on the whole branch, alternating Opus and Sonnet, judging Receipt Matcher mainly as a product.
**Converged:** No. Round 8 still raised four warnings (no blocker). Each was fixed and re-tried by an isolated agent on a planted input; the fixes were not reviewed again, because the loop stops at 8 rounds.

**Validation:** after rebasing on origin/main, `node --test test/` 165 of 165; build problems none; `node tools/old-board.js`: 0.7.16 and 0.8.51 list what they listed (77 teams, 154 roles).

**Trials:** nine isolated runs of Malcolm's rendered instructions, one after each round, several over two or three sessions in one project; each round's new rules had a planted input. Results on kosmos#10435.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [BLOCKER] the shop was not part of pairing, so a same-amount same-day charge at another shop paired --> FIXED: shop agrees or is a short form of the same name
- [WARNING] two identical real purchases collapsed into one; holds, refunds, incoming payments, re-downloaded exports and Excel re-saves not covered --> FIXED
- [WARNING] a fresh session could not tell its own sheet from another's --> FIXED: recognised by its own columns

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] receipts arriving before the export never matched later; a hold posting with a tip left a duplicate; full card numbers could reach the sheet --> FIXED
- [WARNING] standing answers re-asked every month; card fees treated as waiting on a receipt --> FIXED

#### Iteration 3
**Reviewer model:** opus
- [WARNING] one-off answers reused for "the same kind" of charge; fees and transfers settled without the person --> FIXED: reuse only when the person said it holds every time; non-purchases listed
- [WARNING] row model, list order, signs, lost rows and the person's edits undefined --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] several candidate lines (a daily coffee) paired almost nothing --> FIXED: the line on the receipt's own day pairs
- [WARNING] a receipt could join a pending hold --> FIXED: never paired with a hold
- [WARNING] no DOUBTFUL mark for a half-read figure --> FIXED
- [WARNING] an all-positive export's direction was guessed --> FIXED: asked, only when a refund needs a line
- [NIT] copy row, Waiting timing, goal wording --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] tip rule contradicted itself; Waiting listing unclear; list order incomplete; phone-pay device numbers; cash receipts placed beside unrelated lines; one receipt over several lines; a clearer copy opened a new question --> FIXED
- [CONVENTION] non-purchase status, ownership after the person adds a column, a status the person types --> FIXED
- [NIT] archetype too close to CSV Cleaner's; signs written one way --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] near-miss line marked Waiting; standing answers had no home; a year's export flooded the list; late-posting holds read as missing; double charges not flagged; copy rule unclear; competing receipts --> FIXED
- [CONVENTION] drafts and the never list --> FIXED
- [NIT] several receipts in one photo --> FIXED: asked about

#### Iteration 7
**Reviewer model:** opus
- [BLOCKER] a date like 03/04/26 had to fit the window under both readings, so about a third of US receipts could never pair --> FIXED: the paired line settles it when exactly one reading fits
- [WARNING] card rule for exports with no card digits; signed-amount direction (Amex); Waiting reference point; survey text listed as a request; cross-currency difference --> FIXED
- [NIT] drafts only to known contacts; goal wording; help text --> FIXED
- Trial: two real lunches against two identical lines held as a question --> FIXED: alike receipts and lines pair one to one when equal in number

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] "card payments" read two ways --> FIXED: bill payments to the card
- [WARNING] two alike receipts with no number or time --> FIXED: asked about once as a possible copy
- [WARNING] several holds could be one posted line --> FIXED: listed, none replaced
- [WARNING] nowhere to write while a foreign matches.csv is asked about --> FIXED: malcolm-matches.csv beside it
- [NIT] garbled accents, currency in the never list, goal wording --> FIXED
- [NIT] intro paragraph is long; "Settled" and "held" undefined; a missing year on a receipt date --> DEFERRED, wording only
- Trial 9: the person's own matches.csv left untouched with the fallback files; two fuel holds and one posted line listed, none replaced; a photo and an email of one coffee asked about; a garbled CAFÃ© paired with CAFÉ; a bill payment to the card listed
