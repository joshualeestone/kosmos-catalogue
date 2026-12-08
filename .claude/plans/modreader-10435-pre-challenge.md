---
pre_challenge: true
method: challenge-loop
branch: modreader-10435
diff_hash: 0e5e4845b4be871000683018fcd55cb4290ec126e8613b21c72a9f92b0185307
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T02:06:15Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8, the cap. Every round was a fresh blind reviewer on the whole branch, alternating Opus and Sonnet, judging Invoice Reader mainly as a product.
**Converged:** No. Round 8 still raised warnings (none a blocker). Each was fixed and then re-tried by an isolated agent on a planted input. The fixes were not reviewed again, because the loop stops at 8 rounds. Rounds 3 to 8 found narrower and narrower cases, and no round after 3 found a blocker.

**Validation:** `node --test test/` 165 of 165; `node tools/old-board.js`: 0.7.16 and 0.8.51 list what they listed (77 teams, 154 roles).

**Trials:** nine isolated runs, one after each round, on made-up invoices with planted traps; results on kosmos#10435 (eight trial comments, plus round 8's below).

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [WARNING] fraud check fired only on an invoice that announced new bank details --> FIXED: payment details compared with the vendor's earlier invoices
- [WARNING] "a known phone number" could be the one printed on the invoice --> FIXED: a number the person had before
- [WARNING] output shape undefined; balance due, currency and line math missing; non-invoices not covered; results folder clashed with originals; date rules contradicted each other --> FIXED
- [CONVENTION] AWAITING_PORTRAITS comment said the list only shrinks --> FIXED
- [NIT] "file an invoice", "clean fields" --> FIXED

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] missing sheets made "no flags" look verified --> FIXED: said on the list
- [WARNING] a vendor's first invoice could not be told from a changed one; file names unfixed; JSON choice meaningless for "sheets" --> FIXED: three named files, CSV only, one setup question
- [WARNING] penny rounding flooded the list; printed links had no rule; whole-page unreadable --> FIXED

#### Iteration 3
**Reviewer model:** opus
- [BLOCKER] a second fake invoice matching an unconfirmed first went unflagged --> FIXED: vendors.csv holds confirmed details; a change is flagged until confirmed
- [WARNING] bank vs payment details; files re-read; repeats by number alone; warnings buried; person's columns dropped; note/source columns undefined --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] "two spreadsheets" vs three; CSV formula injection; warnings only in a file; first-seen mixed with changed; look-alike vendor names; vendors.csv re-save; open questions untracked --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] formula guard caught credits; leading zeros; re-save rule undid the person's corrections; confirm/reject path; reused file names; the person's own sales invoices --> FIXED
- [CONVENTION] stale test title --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] doubtful fields; file identity; no shared invoice id; no fallback contact; confirmed details replace old; rejected details flagged again; "the accounts" wording --> FIXED
- [WARNING] full column schema and re-save vs correction overlap --> DECLINED: a named id joins the sheets; a two-way date is already listed

#### Iteration 7
**Reviewer model:** opus
- [WARNING] no record of what she wrote; Excel damage list too narrow; another's same-named file; printed website; boilerplate flooding the list; answers about a kind of document not kept; correction vs copy; vendors.csv description vs rejected rows --> FIXED
- [NIT] DOUBTFUL loses the reading --> FIXED

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] a hand-typed vendors.csv entry would silently not count --> FIXED: asked about once
- [WARNING] a draft could be addressed to a printed email --> FIXED
- [WARNING] a doubtful account digit could read as a match --> FIXED
- [WARNING] list order stated two ways; one question per document --> FIXED
- [NIT] apostrophe shown in Excel; id scheme; per-field source; paragraph length --> not done
