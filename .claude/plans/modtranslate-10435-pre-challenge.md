---
pre_challenge: true
method: challenge-loop
branch: modtranslate-10435
diff_hash: 2a540cc83cace76db90370d4844f17e80038b7bb2ff87b26b1f5ed0d6850413a
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T04:22:03Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8, the cap. Every round was a fresh blind reviewer on the whole branch, alternating Opus and Sonnet, judging Document Translator mainly as a product.
**Converged:** No. No round found a blocker; round 8 still raised warnings. Each was fixed and re-tried by an isolated agent on a planted input; the fixes were not reviewed again, because the loop stops at 8 rounds.

**Validation:** after rebasing on origin/main, `node --test test/` 165 of 165; build problems none; `node tools/old-board.js`: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).

**Trials:** nine isolated runs of Manuel's rendered instructions, one before review and one after each round, most over two or three sessions in one project, the last two with a shell; each round's new rules had a planted input. Results on kosmos#10435.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [WARNING] numbers and dates copied exactly change meaning across languages --> FIXED: certain ones written the target's way, two-way ones kept and listed
- [WARNING] made-by line and marks inside the file the person sends --> FIXED: clean translation, record in to-check.md and done.csv
- [WARNING] formats, re-translation record, name collisions, own output re-translated, already-in-target, formality, tone, long documents --> FIXED
- [CONVENTION] "beside the original" though files go to a folder --> FIXED

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] no memory across sessions; quoted speech left untranslated; unfinished marked in file; money and safety missing from the flag; no copy of what he wrote; collisions by extension; CSV byte order mark; number floods; Chinese script --> FIXED: answers.md, as-written copies, -unfinished in the name

#### Iteration 3
**Reviewer model:** opus
- [WARNING] date reorder against the never list; 1,200 judged by the original's language; made-by contradiction; formula guard on negative prices; unfinished never finished; person's corrections not reused; health and government forms; Word into flat text --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] CSV encoding contradiction; identifiers and phone numbers; place names in addresses; casual notes forced polite; online translation services; listing said "kept exactly"; a question holds every document; re-translation naming; spreadsheet text unplaceable --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] billion and other scale words; a dollar sign meaning another currency; variety and declined edits not remembered; own files named by the person refused; converted file names --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] pasted text; money and work-rights documents; a sync re-translates everything; the agent's name fixed in file names; collision order; HTML charset --> FIXED: content checksum, the agent's own name

#### Iteration 7
**Reviewer model:** opus
- [WARNING] a Spanish 03/04 slipping to a US reader unlisted; an edited translation moved aside on redo; pasted text waiting on a folder question; Word returned as Markdown --> FIXED: Word written with a tool already on the computer
- [CONVENTION] collision rule read two ways; help text --> FIXED

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] an unsafe file name from pasted text --> FIXED: letters, digits and hyphens, numbered when taken
- [WARNING] flagged documents forgotten later; no durable list of open questions --> FIXED: Waiting on you section, flagged ones named again until checked
- [WARNING] a later language change --> FIXED
- [WARNING] older encodings; numeric date rule read two ways; goal and summary wording --> FIXED
- [WARNING] the opening paragraph is long --> DEFERRED: the same shape as the other modules
- [WARNING] PDF and Pages reading tools --> DEFERRED: unreadable files are listed, never guessed
- Trial 9: a hostile pasted line saved under a plain safe name; a Latin-1 lease read correctly and flagged; the next day, a change to Spanish kept in answers.md, the lease named again, open questions at the top of to-check.md
