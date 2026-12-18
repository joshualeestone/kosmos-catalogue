---
pre_challenge: true
method: challenge-loop
branch: dowell-11473
diff_hash: 5fc8ceeccfa1172fbe35225dbf029c85d89abd5f9aac398b802b305302893eea
validation: passed
subdir_audit: passed
timestamp: 2026-12-18T15:39:13Z
iterations: 2
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 2
**Converged:** Yes
**Total findings:** 1 (0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 5 NITs)
**Fixed:** 1 | **Deferred:** 0 | **Asked (awaiting user):** 0

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] build.js:272 - the source-side marker check did not blank `well`, so {{NAME}} in a What you do well item was refused while How you work takes it --> FIXED (commit 14f1d7e): `well: []` added; test with How you work as the control and an unknown marker refused; proved red by reverting the fix
- [NIT] tools/import-packet.js:29 - the importer does not know the heading --> plan's "Not in this change" now names it (fails closed)
- [NIT] test/role-format.test.js:1 - file header did not name the section --> updated in 14f1d7e
- [NIT] test/role-format.test.js:150 - no test of the section after an archetype --> added in 14f1d7e

#### Iteration 2
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 0 WARNINGs, 0 CONVENTIONs, 2 NITs
**Self-generated:** 0 of the above
**Duplicates of prior findings (confirmed resolved):** 1 (the importer note, already named in the plan)
**Converged** - no new actionable findings.

### Final Ledger

| # | Iter | Category | File:Line | Origin | Description | Status | Resolution |
|---|------|----------|-----------|--------|-------------|--------|------------|
| 1 | 1 | WARNING | build.js:272 | BRANCH | {{NAME}} refused in What you do well, allowed elsewhere | FIXED | 14f1d7e |

### NITs (non-blocking, across all iterations)
- [NIT] tools/import-packet.js:29 - importer does not know the heading; named in the plan as out of scope (iteration 1, re-noted iteration 2)
- [NIT] test/role-format.test.js header - now names the section (iteration 1)
- [NIT] archetype plus What you do well test - added (iteration 1)
- [NIT] lib/source.js:94 - roleText writes no heading for an empty `well`, which build.js refuses; matches ask/never, parseRole never yields an empty list (iteration 2)

### Strengths (across all iterations)
- The three places that know the section order (SECTIONS, roleText, instructions) agree, and the round-trip test catches drift between them (iteration 1)
- The count check is tested on both sides of the limit with premise asserts and controls; every new test proved red by mutation (iterations 1 and 2)
- Optional section: every existing role builds unchanged, pinned by the old-shape and no-heading controls (iteration 1)
