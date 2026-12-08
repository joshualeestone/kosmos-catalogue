---
pre_challenge: true
method: challenge-loop
branch: salestax-10411
diff_hash: d05704762e9c88da4428bfcaee1609242aa9fbd5a919e76ff7b4df5779c55652
validation: passed
subdir_audit: passed
timestamp: 2026-12-08T00:05:47Z
iterations: 4
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 4
**Converged:** Yes. Round 4 found no findings. A trial on the final text passed every answer-key item.

Every round was a fresh blind reviewer on the whole branch, nothing pre-cleared, alternating Opus and Sonnet.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [WARNING] the lead's title "Filing Builder" contradicted the narrowing --> FIXED (1e88cca): Workpaper Builder
- [WARNING] "says nothing is owed" could read as "you owe nothing" --> FIXED (1e88cca)
- [WARNING] exempt marks were never read, and the blank exempt-rules case was in no focus line --> FIXED (1e88cca)
- [WARNING] nothing said what happens to fees --> FIXED (1e88cca)
- [WARNING] the lead forbade only contacting a tax authority, not sending --> FIXED (1e88cca)
- [WARNING] tax at the rate read as the amount owed --> FIXED (1e88cca): shown as a check
- [NIT] work folder and purpose assumed a rate table; unreadable files not reported --> FIXED (1e88cca)

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] the promise said each place you sell in and rates from your files --> FIXED (5a29a95)

#### Iteration 3
**Reviewer model:** opus
- [WARNING] rate-table help disagreed with the lead when blank, and was not in the house shape --> FIXED (2603cb6)
- [WARNING] the lead could judge a sale exempt without the files showing it --> FIXED (2603cb6)
- [NIT] "fees" could include charges to the customer; the purpose sorted fees by place --> FIXED (2603cb6)

#### Iteration 4
**Reviewer model:** sonnet
- no findings

### Validation
- `node --test test/`: 134 pass, 0 fail before the rebase; 154 pass, 0 fail after it (main's old-board check included).
- `node build.js --check`: ok.
- Old board 0.8.51 lists 77 on this build.
- Trial on the final text: every answer-key item met; sources unchanged.

#### Iteration (post-review change, 2026-12-07 18:05 CST)
PigeonPete's two portraits added (checked by eye against the avatar blocks; bytes equal to his files) and the two ids taken off AWAITING_PORTRAITS. Rebased onto main after kosmos-catalogue#28 (the old-board check); test conflicts resolved by bin/resolve-catalogue-test.py. Net test change is exactly sales-tax-prep joining the workflowTeams list; the team file is byte-identical to the reviewed branch. 154 of 154 pass (exit 0), the old-board check included. Ship: yes.
