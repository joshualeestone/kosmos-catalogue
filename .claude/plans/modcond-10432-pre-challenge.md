---
pre_challenge: true
method: challenge-loop
branch: modcond-10432
diff_hash: 592e3832e277c45c7b28bf98c6d905a51912fd019bad09f7acd3a3a0f97e8f3f
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T07:21:55Z
iterations: 21
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 21. The first 8 were the normal loop (cap reached with a BLOCKER open, so the cap did not end it, per Baron's rule on catalogue #56). Rounds 9 to 21 were blind rounds on each blocker fix and its follow-ups, run until one came back with no BLOCKER and no WARNING.
**Converged:** Yes. Round 21 (sonnet, on 13502c21de, reading the three commits since round 18's blocker) found nothing above NIT. Its four NITs are declined below and carried to kosmos#10432.

Every round was a fresh blind reviewer, alternating Opus and Sonnet. Every fix was tried on the agent itself with a planted input for the rule it added (trials tc-*, tr2-* to tr20-* in the run notes on kosmos#10432).

### Per-Iteration Breakdown

#### Iteration 1 to 5 (one per module: invoice-reader, receipt-matcher, meeting-notes, document-translator, invoice-chaser)
**Reviewer model:** opus and sonnet, alternating
- [WARNING] round-8 fixes of catalogue #44, #49, #52, #53, #58 carried gaps (fresh-session file ownership, held entries, dates) --> FIXED (4aa3952, 173d758)

#### Iteration 6
**Reviewer model:** opus (whole branch)
- [BLOCKER] Helen's new ownership test failed on her own vendors.csv in a fresh session, dropping confirmed and rejected bank details --> FIXED (65ce0e9, e13fc47)
- [WARNING] five warnings (held payment applied twice, person's sheet taken for Malcolm's, ambiguous dates) --> FIXED (65ce0e9)

#### Iteration 7
**Reviewer model:** sonnet
- [WARNING] source form, matched-on column, owed.csv order --> FIXED (b28ac38)

#### Iteration 8
**Reviewer model:** opus
- [WARNING] typed "not theirs", held entries, folder in setup answers --> FIXED (4f41558, fb18a13 simplification)

#### Iteration 9
**Reviewer model:** sonnet
- [WARNING] a change to not theirs, yours-after-all --> FIXED (40b6406)

#### Iteration 10
**Reviewer model:** opus
- [WARNING] rejection lost on an edited row; heading names --> FIXED (afef4a2)

#### Iteration 11
**Reviewer model:** sonnet
- [WARNING] status ambiguity; rejected row edited or deleted; half-owned pair --> FIXED (b9fd1a3)

#### Iteration 12
**Reviewer model:** opus (whole branch, the 8-round cap reached here for the normal loop)
- [BLOCKER] removing one column made Helen disown vendors.csv, so a rejected account went unflagged --> FIXED (c5756cd)
- [WARNING] typed rejections, tidied Receipt Matcher list, deleted receipt rows, helen- files --> FIXED (c5756cd)

#### Iteration 13
**Reviewer model:** sonnet
- [BLOCKER] needs-a-look.md has no source cells, so a tidied list split the pair; deleted receipt rows re-added --> FIXED (b4bc864): one record file per agent, read first, as Document Translator and Meeting Notes already do

#### Iteration 14
**Reviewer model:** opus
- [BLOCKER] a person's file put at a named path could be written to --> FIXED (fc1b676)
- [WARNING] second copy of rejections, yours-after-all, deleted invoice rows, renamed headings --> FIXED (fc1b676)

#### Iteration 15
**Reviewer model:** sonnet
- [WARNING] fallback column lists dropped; Receipt Matcher pair start; foreign-file test --> FIXED (f739679)

#### Iteration 16
**Reviewer model:** opus
- [WARNING] removed source column disowned the sheet; header-only sheet asked needlessly --> FIXED (e8bf495)

#### Iteration 17
**Reviewer model:** sonnet
- [WARNING] test too loose; answers in a set-aside sheet had no home --> FIXED (158daa3, b2e3e3a): answers live in the record

#### Iteration 18
**Reviewer model:** opus and sonnet (two rounds, 9a912bc and bd7498d)
- [WARNING] most-columns test needs an own column; rebuilt source fills only what is certain; vendors.csv uses its status column; record keeps confirmations --> FIXED (9a912bc, bd7498d)

#### Iteration 19
**Reviewer model:** opus
- [BLOCKER] "a recorded confirmation is used only to restore a deleted row" let a find-and-replace on a confirmed bank number pass unflagged --> FIXED (4267211); trial tr19: flagged
- [WARNING] status-column wording --> FIXED (4267211)

#### Iteration 20
**Reviewer model:** sonnet and opus
- [WARNING] spreadsheet-save carve-out; per way of paying; deleted-row answer recorded; renaming the vendor dodged the check --> FIXED (de8ba7c, 13502c2); trial tr20: rename plus replace flagged

#### Iteration 21
**Reviewer model:** sonnet (on 13502c21de)
- No BLOCKER, no WARNING.
- [NIT] "no longer the vendor's" not said to be a rejection --> DECLINED here, carried to kosmos#10432: most readers treat it as one, and changing it reopens reviewed text
- [NIT] an edited unconfirmed row's comparison basis not restated --> DECLINED here, carried to kosmos#10432: needs an earlier confirmed change plus a later edit
- [NIT] a renamed row is asked about (safe, noisy) --> DECLINED: asking is the safe direction
- [NIT] the deleted-row question itself is not in the record --> DECLINED: an unanswered question stays listed in needs-a-look.md

### Validation
- npm test: 165 pass, 0 fail at 13502c21de.
- build problems: [] at every commit.
- tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).
