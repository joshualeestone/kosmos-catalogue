---
pre_challenge: true
method: challenge-loop
branch: youverb-11102
diff_hash: e9d081eb47206f09f694a0c625947de41409591acdae6cc7ce7fad0531f252e5
validation: passed
subdir_audit: passed
timestamp: 2026-12-14T20:28:50Z
iterations: 8
converged: false
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8
**Converged:** No. Stopped at the fleet's 8-round cap (Splinter 2026-10-22, Josh told: past 8, continue only while a BLOCKER is open). No BLOCKER was raised in any round; round 8's one WARNING was a documentation gap, fixed in f49c3231b.
**Total findings:** 51 (0 BLOCKERs, 19 WARNINGs, 1 CONVENTION, 31 NITs)
**Fixed:** 19 | **Deferred:** 1 | **Asked (awaiting user):** 0

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 3 WARNINGs, 0 CONVENTIONs, 6 NITs
**Self-generated:** 0 of the above
- [WARNING] build.js:617 - plural noun after an object "the person" refused, and the advice (add to both lists) would break the page --> FIXED (28833a875): a never-a-verb list and a message naming it
- [WARNING] test/catalogue.test.js:1549 - test justified the noun refusal with a false reason --> FIXED (28833a875)
- [WARNING] build.js:614 - one adverb skipped where the page skips any run --> FIXED (28833a875)
- [NIT] a bare adverb refused; stricter than the page (documented in the plan); hyphenated verbs; only the first word reported; size pin weak; adverb dropped from the message

#### Iteration 2
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 3 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 2 of the above (the noun list and the hyphen rule, both from iteration 1)
- [WARNING] build.js:620 - words that are never verbs (this, as, access) refused --> FIXED (98dc4c141): "ss" rule and NOT_VERBS
- [WARNING] build.js:612 - noun list held words that are also verbs (questions, details) --> FIXED (98dc4c141)
- [WARNING] build.js:615 - hyphen handling unverified against the page --> FIXED (98dc4c141): read the page's \w+; hyphenated words get "reword"
- [NIT] dead possessive check; size pin; list not checked

#### Iteration 3
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 4 WARNINGs, 0 CONVENTIONs, 4 NITs
**Self-generated:** 2 of the above (the hyphen rule and the curly possessive test)
- [WARNING] build.js:619 - an apostrophe cuts the page's word ("you doesn't") --> FIXED (80adfb3d0): the build runs the page's own rewrite and judges what it shows
- [WARNING] build.js:625 - hyphenated word judged by its last letter ("you logs-in") --> FIXED (80adfb3d0)
- [WARNING] test/catalogue.test.js:1557 - curly possessive pinned as fine, the page shows "you’s" --> FIXED (80adfb3d0)
- [WARNING] build.js:619 - "nevertheless" read as "never" by the page --> FIXED (80adfb3d0)
- [NIT] message wording; "its" refused; plural wording; "straight to the person"

#### Iteration 4
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 3 WARNINGs, 1 CONVENTION, 2 NITs
**Self-generated:** 1 of the above (the cut-word rule from iteration 3)
- [WARNING] build.js:643 - hyphenated nouns ("follow-ups") refused --> FIXED (38f4801b1): a whole hyphenated word can be listed
- [WARNING] build.js:638 - an adverb the page does not skip hides the verb ("you also approves") --> FIXED (38f4801b1)
- [WARNING] build.js:610 - advice to list a non-verb could hide a verb after it --> FIXED (38f4801b1)
- [CONVENTION] build.js:349 - confirmed consistent, no change --> DEFERRED: not a defect
- [NIT] "and changes nothing" replacement (FIXED 38f4801b1); ASCII \w (documented)

#### Iteration 5
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 3 WARNINGs, 0 CONVENTIONs, 4 NITs
**Self-generated:** 1 of the above (the adverb look-ahead from iteration 4)
- [WARNING] build.js:654 - "the person who approves" passes --> FIXED (8151fc748): verbAhead past skipped words
- [WARNING] build.js:614 - NOT_VERBS comment claimed a listed verb after it is refused --> FIXED (8151fc748)
- [WARNING] build.js:657 - chained adverbs and contractions after an adverb --> FIXED (8151fc748)
- [NIT] "ly" adjectives (documented cost); listed verb as noun (out of scope, in the plan); hyphen advice on every reword (FIXED); "you" form and count in the advice (FIXED)

#### Iteration 6
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 3 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 2 of the above (the comma rule and the test message)
- [WARNING] build.js:620 - a comma straight before a verb refused --> FIXED (49aab4fb7)
- [WARNING] build.js:612 - too, instead, ever missing --> FIXED (49aab4fb7), list marked not exhaustive
- [WARNING] test/catalogue.test.js - test message claimed every word can be a verb --> FIXED (49aab4fb7)
- [NIT] dead adverb check (FIXED); cap edge test (FIXED); plan list formatting

#### Iteration 7
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 2 of the above (the comma rule from iteration 5 and its test)
- [WARNING] build.js:621 - ", then files it" refused although the agent files --> FIXED (e705b5984): a comma ends the clause except before "who"
- [WARNING] test/catalogue.test.js:1570 - test sentence hid the finding --> FIXED (e705b5984)
- [NIT] "that" read noun as verb (FIXED, "that" dropped and the gap documented); plan count wording (FIXED); comma inside "you ... verb" (documented gap)

#### Iteration 8
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] build.js:626 - plain plural nouns after an object "the person" refused, cost not documented --> FIXED (f49c3231b): named in the plan and the NOT_VERBS comment
- [NIT] "who" slot count (FIXED in the comment); plan blank line (FIXED); size pin (documented weak point)
**Stopped at the 8-round cap with no BLOCKER open.**

### Final Ledger

| # | Iter | Category | File:Line | Origin | Description | Status | Resolution |
|---|------|----------|-----------|--------|-------------|--------|------------|
| 1 | 1 | WARNING | build.js:617 | BRANCH | noun after object refused, bad advice | FIXED | 28833a875 |
| 2 | 1 | WARNING | test/catalogue.test.js:1549 | BRANCH | false reason in test | FIXED | 28833a875 |
| 3 | 1 | WARNING | build.js:614 | BRANCH | one adverb only | FIXED | 28833a875 |
| 4 | 2 | WARNING | build.js:620 | BRANCH | never-verbs refused | FIXED | 98dc4c141 |
| 5 | 2 | WARNING | build.js:612 | SELF | noun list held verbs | FIXED | 98dc4c141 |
| 6 | 2 | WARNING | build.js:615 | SELF | hyphen unverified | FIXED | 98dc4c141 |
| 7 | 3 | WARNING | build.js:619 | BRANCH | apostrophe cut | FIXED | 80adfb3d0 |
| 8 | 3 | WARNING | build.js:625 | SELF | hyphen by last letter | FIXED | 80adfb3d0 |
| 9 | 3 | WARNING | test/catalogue.test.js:1557 | SELF | curly possessive | FIXED | 80adfb3d0 |
| 10 | 3 | WARNING | build.js:619 | BRANCH | nevertheless | FIXED | 80adfb3d0 |
| 11 | 4 | WARNING | build.js:643 | SELF | hyphenated nouns | FIXED | 38f4801b1 |
| 12 | 4 | WARNING | build.js:638 | BRANCH | unskipped adverb | FIXED | 38f4801b1 |
| 13 | 4 | WARNING | build.js:610 | BRANCH | non-verb hides verb | FIXED | 38f4801b1 |
| 14 | 4 | CONVENTION | build.js:349 | BRANCH | consistency confirmed | DEFERRED | not a defect |
| 15 | 5 | WARNING | build.js:654 | SELF | who approves | FIXED | 8151fc748 |
| 16 | 5 | WARNING | build.js:614 | BRANCH | comment overclaimed | FIXED | 8151fc748 |
| 17 | 5 | WARNING | build.js:657 | SELF | chained adverbs | FIXED | 8151fc748 |
| 18 | 6 | WARNING | build.js:620 | SELF | comma before verb | FIXED | 49aab4fb7 |
| 19 | 6 | WARNING | build.js:612 | BRANCH | missing adverbs | FIXED | 49aab4fb7 |
| 20 | 6 | WARNING | test/catalogue.test.js | SELF | test message wrong | FIXED | 49aab4fb7 |
| 21 | 7 | WARNING | build.js:621 | SELF | ", then files" refused | FIXED | e705b5984 |
| 22 | 7 | WARNING | test/catalogue.test.js:1570 | SELF | test hid finding | FIXED | e705b5984 |
| 23 | 8 | WARNING | build.js:626 | BRANCH | plural noun cost undocumented | FIXED | f49c3231b |

### Outstanding questions (ASKED, still unresolved when the run ended)
None.

### NITs (non-blocking, across all iterations)
- [NIT] YOU_VERBS is pinned by size and samples only; a swapped word passes (iterations 1, 2, 8; documented in the plan)
- [NIT] ASCII \w: an accented word is cut on the page and not checked (iteration 4; documented)
- [NIT] "ly" adjectives refused ("monthly reviews") (iteration 5; documented cost)
- [NIT] a listed verb used as a noun is cut to its base on the page (iteration 5; out of scope, in the plan)
- [NIT] "the person that approves" and a comma inside "you ... verb" pass (iteration 7; documented gaps)

### Strengths (across all iterations)
- YOU_VERBS matches the page's MARKET_YOU_VERB key for key and value for value, measured by reviewers in iterations 1, 3, 4, 5, 7, 8
- The build runs the page's own rewrite and quotes what the page would show, so the refusal shows the author the actual defect
- Every test has a control (the real sources pass) and the team and module paths are checked end to end; each rule was mutation-checked red
- The real catalogue (824 focus lines, 124 with "the person") produces no refusal
