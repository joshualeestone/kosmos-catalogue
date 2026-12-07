---
pre_challenge: true
method: challenge-loop
branch: pagesrace-10417
diff_hash: ee09473ca0f40605ca26356c06fff6904d5ee606ccd62e42617b0a42cde6a79a
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T23:05:15Z
iterations: 8
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8
**Converged:** Yes (iteration 8 found no NEW finding after deduplication; it was also the reviewer's cap of 8 rounds)
**Total findings:** 20 actionable (0 BLOCKERs, 15 WARNINGs, 5 CONVENTION-level doc items folded into the WARNING/NIT fixes) plus NITs
**Fixed:** 17 | **Deferred:** 3 | **Asked (awaiting user):** 0

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] check-deploy.js:3 — header still said "the deploy job's last gate" --> FIXED (4bef66859e)
- [WARNING] .github/workflows/publish.yml:178 — no test pins that only deploy holds pages: write / id-token: write --> FIXED (4bef66859e), mutation control: adding pages: write to stage fails the test
- [NIT] publish.yml:166 — step name said "deploy" in stage --> FIXED
- [NIT] README.md:189 — long lines --> FIXED
- [NIT] publish.yml:183 — comment at job indentation attaches to stage in the test parser --> FIXED (moved inside deploy)

#### Iteration 2
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 1 WARNING, 0 CONVENTIONs, 2 NITs
**Self-generated:** 0 of the above
- [WARNING] publish.yml:187 — the split rests on job start-up outlasting the listing lag; nothing catches a repeat miss --> DEFERRED this round (named in plan as weakest premise); re-raised in 3, then FIXED in 3 and 6
- [NIT] README.md:187 — orphan line --> FIXED (3620f50c25, 77971fc42d)
- [NIT] check-deploy.js — file keeps the deploy name --> left (rename spreads across tests)

#### Iteration 3
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 0 of the above
- [WARNING] publish.yml:173 — no backstop for the listing lag --> FIXED (77e6dc9347, a REST-list wait; replaced in iteration 6)
- [WARNING] publish.yml:169 — re-run behaviour undocumented --> FIXED via the wait step's comment (later removed with the wait; see iteration 7 deferral)
- [NIT] check-deploy.js:63 — "deploying serial" message --> FIXED ("checked serial")
- [NIT] publish.yml:107 — sign comment said "sign or deploy" --> FIXED
- [NIT] README.md — "every job re-checks the tip" untrue of confirm --> FIXED ("every job that can publish")

#### Iteration 4
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 3 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 2 of the above (the wait step's own comment and test, written in iteration 3)
- [WARNING] publish.yml:194 — the wait's comment overclaimed ("backstop for the lag") --> FIXED (98b7051df2), claim deleted to a plain description
- [WARNING] publish.yml:171 — speculative re-run explanation in the comment --> FIXED, claim deleted
- [WARNING] test/catalogue.test.js:858 — the wait's logic and actions: read untested --> FIXED, with a mutation control (accepting 0 fails the test)
- [NIT] stderr hidden; trailing sleep; README long lines --> FIXED

#### Iteration 5
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs (plus 1 duplicate of iteration 2/3's premise concern), 0 CONVENTIONs, 2 NITs
**Self-generated:** 2 of the above
- [WARNING] publish.yml:201 — non-numeric answers took the "multiple" branch --> FIXED (3d862fb06b), case arms exercised by hand
- [WARNING] publish.yml:188 — expired artifacts counted --> FIXED (select unexpired)
- [NIT] test anchored on the echo text --> FIXED

#### Iteration 6
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 1 WARNING (the REST list is not the list deploy-pages reads, raised for the third time), 1 speculative WARNING, 2 NITs
**Self-generated:** 1 of the above
- [WARNING] publish.yml:195 — the wait reads a different list from deploy-pages --> FIXED (0cd1a01f1a): wait removed, replaced by a second deploy-pages attempt 20 s after a failed first; actions: read removed
- [WARNING] publish.yml:190 — duplicate upload on a stage re-run --> DEFERRED: the code that raised it was removed; deploy-pages refuses duplicates itself and fails closed

#### Iteration 7
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 2 WARNINGs, 0 CONVENTIONs, 3 NITs
**Self-generated:** 1 of the above
- [WARNING] publish.yml:458 — retry comment justified only the lookup miss while the code retries any failure --> FIXED (ba16237701), comment now says any failure
- [WARNING] publish.yml:434 — does a deploy-only re-run see stage's artifact from an earlier attempt? --> DEFERRED: measured, run 47920957281 was a re-run and its deploy-pages listed 4 artifacts including the earlier attempt's github-pages, so the listing spans attempts
- [NIT] environment url fallback not pinned --> FIXED (test)
- [NIT] header "by a second" vs measured 0.4/0.7 s --> FIXED
- [NIT] check-deploy.js name --> left

#### Iteration 8
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 0 WARNINGs, 0 CONVENTIONs, 1 NIT
**Self-generated:** 0 of the above
**Duplicates of prior findings (confirmed resolved):** 1 (retry covers any failure; documented, iteration 7)
**Converged** — no new actionable findings.

### Final Ledger

| # | Iter | Category | File:Line | Origin | Description | Status | Resolution |
|---|------|----------|-----------|--------|-------------|--------|------------|
| 1 | 1 | WARNING | check-deploy.js:3 | BRANCH | stale "deploy job" header | FIXED | 4bef66859e |
| 2 | 1 | WARNING | publish.yml:178 | BRANCH | permission split unpinned | FIXED | 4bef66859e |
| 3 | 2 | WARNING | publish.yml:187 | BRANCH | no backstop for listing lag | FIXED | 77e6dc9347, 0cd1a01f1a |
| 4 | 3 | WARNING | publish.yml:169 | BRANCH | re-run behaviour undocumented | FIXED | 77e6dc9347 |
| 5 | 4 | WARNING | publish.yml:194 | SELF | wait comment overclaims | FIXED | 98b7051df2 (claim deleted) |
| 6 | 4 | WARNING | publish.yml:171 | SELF | speculative re-run claim | FIXED | 98b7051df2 (claim deleted) |
| 7 | 4 | WARNING | test/catalogue.test.js:858 | BRANCH | wait logic untested | FIXED | 98b7051df2 |
| 8 | 5 | WARNING | publish.yml:201 | SELF | non-numeric to multiple branch | FIXED | 3d862fb06b |
| 9 | 5 | WARNING | publish.yml:188 | SELF | expired artifacts counted | FIXED | 3d862fb06b |
| 10 | 6 | WARNING | publish.yml:195 | SELF | REST list is not deploy-pages' list | FIXED | 0cd1a01f1a |
| 11 | 6 | WARNING | publish.yml:190 | BRANCH | duplicate upload on stage re-run | DEFERRED | code removed; fails closed |
| 12 | 7 | WARNING | publish.yml:458 | SELF | retry comment narrower than code | FIXED | ba16237701 |
| 13 | 7 | WARNING | publish.yml:434 | BRANCH | deploy-only re-run cross-attempt | DEFERRED | measured on run 47920957281 |

### NITs (non-blocking, across all iterations)
- [NIT] check-deploy.js — keeps the "deploy" name though it runs in stage (iterations 2, 3, 7)
- [NIT] publish.yml:196 — a retry that succeeds leaves a green job with a red step; a ::warning:: annotation would surface it (iteration 8)

### Strengths (across all iterations)
- The upload now runs with contents: read only; pages: write and id-token: write sit in deploy alone, pinned by a test (iterations 1, 7, 8)
- The split test fails on main's workflow (control run), and each added assertion had a mutation control
- Every job that can publish still re-checks the tip of main; check-deploy still gates the upload
