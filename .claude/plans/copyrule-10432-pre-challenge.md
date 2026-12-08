---
pre_challenge: true
method: challenge-loop
branch: copyrule-10432
diff_hash: c509acc6a6279491df35be0de063f9afd368cb6ea5165f9421a5c928624581d1
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T10:28:06Z
iterations: 1
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 1
**Converged:** Yes. Round 1 (sonnet, on f8ff0c839e) found nothing above NIT.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** sonnet (on f8ff0c839e, the copy rule)
- Checked: the sentence still reads as one rule with its main verb; no contradiction with the never-lists, the record, or what is cited as the source; no Mac-only wording added; both modules identical apart from the folder name; no em dash in any spelling, no tilde; npm test 165 of 165.
- [NIT] "the person's folders" could be read loosely, since the copies folder sits inside the person's project --> DECLINED: "straight into helen-copies" names the one place a copy goes

### Trials (made-up files, an iPhone HEIC photo each)
- Receipt Matcher: the copy went straight into matches/malcolm-copies; a sampler listing receipts/ every 0.2 s saw only the originals; the original HEIC is unchanged by sha256; the receipt paired with its card line.
- Invoice Reader: the copy went straight into fields/helen-copies; the sampler saw only the original in inbox/; unchanged by sha256.

### Validation
- npm test: 165 pass, 0 fail.
- tools/old-board.js: 0.7.16, 0.8.51 and 0.8.52 list what they listed (77 teams, 154 roles).
