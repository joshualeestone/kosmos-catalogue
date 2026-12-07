---
pre_challenge: true
method: challenge-loop
branch: wfteams-10403
diff_hash: 799066f8c86514b8e9e6da73425f4c731f95a948a45f68148094891c2ca60fd5
validation: focused (node --test test/: 132 pass 0 fail at a8530cfe65; node build.js --check: 154 roles and 80 teams, 3 of them with a workflow; the repo has no wider gate, its CI runs the same test step)
subdir_audit: passed
timestamp: 2026-12-07T22:05:50Z
iterations: 2
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 2
**Converged:** Yes
**Total findings:** 4 actionable (0 BLOCKERs, 4 WARNINGs, 0 CONVENTIONs) plus NITs below
**Fixed:** 3 | **Deferred:** 1 | **Asked (awaiting user):** 0

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
**New findings:** 0 BLOCKERs, 4 WARNINGs, 0 CONVENTIONs, 4 NITs
**Self-generated:** 0 of the above
- [WARNING] test/catalogue.test.js:286 - the portrait test walked only teams, so workflow team portraits went unchecked and the AWAITING_PORTRAITS skip was dead --> FIXED (a8530cfe): walks both lists
- [WARNING] test/catalogue.test.js:62,95 - the structural and suggested-name tests read only teams --> FIXED (a8530cfe): keys, ranks, members and names across both lists
- [WARNING] check-deploy.js:48 - the non-list refusal and the workflow portrait hashing had no test --> FIXED (a8530cfe): the check-deploy test strips both lists, puts its one portrait on a workflow team (control passes, a changed byte is refused) and gives workflowTeams {} (refused); removing the workflowTeams spread from check-deploy turned the test red (131 pass, 1 fail), restored from a copy
- [WARNING] build.js:346,401 - a heading used only by workflow teams passes the no-empty-heading guard --> DEFERRED: not reachable on any board. Measured in the installed 0.8.51 page: seededTeamGroups() builds every heading from the teams listed, never from teamGroups (no reader of teamGroups in its engine or server), so a heading with no listed team is never drawn; the marketplace board (slice B) draws headings the same way. Today Money and Marketing and sales also hold plain teams.
- [NIT] build.js:399 - split keyed on entry.workflow --> FIXED (a8530cfe): keys on the source field, and the malformed-block tests now assert the team is in neither list's teams
- [NIT] test/catalogue.test.js:1153 - hard-coded 77 --> FIXED (a8530cfe): comment says it is a tripwire for the hold, updated on purpose
- [NIT] README.md:81 - paragraph split the example from its sentence --> FIXED (a8530cfe): moved after the example
- [NIT] sign.js:49 - pre-sign check did not refuse a non-list workflowTeams --> FIXED (a8530cfe)

#### Iteration 2
**Reviewer model:** sonnet
**New findings:** 0 BLOCKERs, 0 WARNINGs, 0 CONVENTIONs, 2 NITs (after deduplication)
**Self-generated:** 0 of the above
- [WARNING] build.js:351,400 - group used only by workflow teams counts as used --> DUPLICATE of iteration 1's deferred heading finding (same concern, same place); the measurement above stands
- [WARNING] test/catalogue.test.js - the 77 tripwire is brittle --> DUPLICATE of iteration 1's NIT, addressed; reviewer calls it acceptable
- [NIT] check-deploy.js:48, sign.js:49 - a missing workflowTeams passes --> NOT CHANGED: build() always emits it, and tolerating its absence keeps an older artifact checkable
- [NIT] build.js:399 - workflow: null routes to workflowTeams and is refused --> NO CHANGE NEEDED (reviewer's own conclusion)

### Origin of fixes

All fixes are BRANCH (findings on lines this branch introduced or on tests that encoded the old single list). None SELF.

### Proof the change does what the hold needs (Kitty's script on the installed 0.8.51 engine, each catalogue signed with a throwaway key)

- this branch's build: listed 77, workflowTeams [], accounting present
- catalogue main 8c9bf39's build: listed 80, workflowTeams [accounts-payable, month-end-close, sales-lead-generation] (the control)
- the marketplace board (kosmos branch marketscreen-10403, f5a742de) on this branch's build: switch never set 77, off 77, on 80

### Strengths noted by reviewers

- Every text guard runs on the entry before it is routed, so workflow teams keep every check.
- Key, name, rank and portrait-id uniqueness and the avatars orphan check run from the source loop, across both lists.
- The new test has a real control (workflowTeams non-empty; a team given a workflow moves lists).
