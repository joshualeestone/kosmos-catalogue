---
pre_challenge: true
method: challenge-loop
branch: modchaser-10435
diff_hash: a124d03661d9b19723d9c707aa064d0462cfda0821a33d6e4a3bb5a3397fa658
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T06:09:20Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8, the cap. Every round was a fresh blind reviewer on the whole branch, alternating Opus and Sonnet, judging Invoice Chaser mainly as a product.
**Converged:** No. Round 8 found no blocker and six warnings. Each was fixed and re-tried by an isolated agent on a planted input; the fixes were not reviewed again, because the loop stops at 8 rounds.

**Validation:** after rebasing on origin/main (with Slide Maker), `node --test test/` 165 of 165; build problems none; `node tools/old-board.js`: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).

**Trials:** nine isolated runs of Lennox's rendered instructions, one before review and one after each round, several over two sessions, all with a shell; each round's new rules had a planted input. Results on kosmos#10435.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [BLOCKER] the reminder schedule read two ways, several steps at once after a long absence --> FIXED: steps, each due a gap after the person says they sent the one before
- [BLOCKER] after a part payment the reminder asked for the full amount --> FIXED: paid so far and balance columns, named in the draft
- [WARNING] unreported payments, open replies, several invoices to one customer, credit notes, changes not kept, Warm and Plain help, owed.csv header, rewriting drafts, timely promise, pause end --> FIXED
- [NIT] example currency and year, contact names, placeholders, list order, due date wording, purpose, rank gap --> FIXED or accepted (rank 6 is Slide Maker)

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] gap drafts listed as ready, mixed steps in one draft, third reminder's next steps, late defined, nothing after the third --> FIXED
- [NIT] sent-on date, folder rescans, language, rank --> FIXED or accepted

#### Iteration 3
**Reviewer model:** opus
- [WARNING] two-way dates, worked-out due dates, already-chased invoices, third reminder deadline, no last copy, session undefined --> FIXED: owed-last.csv
- [CONVENTION] project goal --> FIXED
- [NIT] fallback name, draft name collisions, bare sent, To line, stale drafts, Done growth, promise --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] no paid question at check-in, fee in the never list, step order per customer, settled invoice in a shared draft, issuer address, do-not-chase, garbled promise, invented deadline --> FIXED
- [NIT] long-overdue Warm, payment details by currency, language --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] a date the person changed undone, Excel encoding damage, name variants, reply order --> FIXED
- [NIT] Plain for long-overdue, changed drafts, own edits, owed-last ownership, non-Latin names, apostrophe, overpayment --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] number-only identity, draft shape, paid question timing, import question flood, stop-contact replies, sender wording, first-use contradiction --> FIXED
- [NIT] pause date, paid stamp, examples --> FIXED

#### Iteration 7
**Reviewer model:** opus
- [WARNING] session undefined, limits overriding the person, debts with no number --> FIXED
- [NIT] two openings, missing To, export addresses, payment change, Plain scope, opening line --> FIXED

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] opening line garbled, messages between check-ins, paid question sentence, Plain override undisclosed, reply order gaps, locked file --> FIXED
- [NIT] language, file names, instalments, wrong clock --> language and file names FIXED; instalments and a wrong clock DEFERRED (listed and asked, never guessed)
- Trial 9: a morning check-in opened with the paid question; a 70-day-late first reminder used Plain and said so; a 3pm message adding an invoice drafted nothing; a read-only list was reported and nothing written elsewhere
