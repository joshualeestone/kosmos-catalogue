---
pre_challenge: true
method: challenge-loop
branch: collect-10411
diff_hash: 5aeecdfaf330012840177209a8cd2006f6a47602d7aadb1078a63add72be1aa5
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T23:34:50Z
iterations: 8
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8 (the cap)
**Converged:** Yes, as the cap rule allows. No BLOCKER in any round. Round 8's one WARNING was fixed with the reviewer's own wording (66f9c6058d) and checked by a trial on the final text, not by a ninth round. Its one NIT is declined below.

Every round was a fresh blind reviewer on the whole branch, nothing pre-cleared.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [WARNING] exact matches never went to the person, so no invoice could be confirmed --> FIXED (199d7ddf09)
- [WARNING] the writer did not know the do-not-remind list --> FIXED (199d7ddf09)
- [WARNING] "how to pay as the invoice says" relied on a file no question asks for --> FIXED (199d7ddf09)
- [WARNING] goal and help promised a reminder for every overdue invoice --> FIXED (199d7ddf09)
- [NIT] lead role accounts (client relationship); the payables role fits --> FIXED (199d7ddf09)
- my own fix made a 224-character line; trimmed (22766f22e2), and a line-length guard added to my checks

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] a "paid by a confirmed match" status the files cannot show --> FIXED (a80af4de8f)
- [WARNING] goal and promise ignored matched and do-not-remind invoices --> FIXED (a80af4de8f)
- [WARNING] blank-tolerance help made any amount a likely match --> FIXED (a80af4de8f)
- [NIT] no state for an invoice the files do not show --> FIXED (a80af4de8f)

#### Iteration 3
**Reviewer model:** opus
- [WARNING] help and matcher disagreed on a customer-only fit --> FIXED (6c2b23d9d2), as "any other fit is likely", so one payment for two invoices stays likely
- [WARNING] an amount-only fit could be called exact --> FIXED (6c2b23d9d2): exact needs the invoice number
- [WARNING] promise contradicted the writer on matched invoices --> FIXED (6c2b23d9d2)
- [NIT] goal ignored do-not-remind; blank sign-off only in help; do-not-remind called not-yet-due invoices overdue --> FIXED (6c2b23d9d2)

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] schedule example "on the due date" names an invoice not yet overdue --> FIXED (95986cadc5)
- [WARNING] a second reminder needs to know the first went out --> FIXED (95986cadc5): unknown unless the files show it
- [WARNING] promise and goal did not name likely matches --> FIXED (95986cadc5)
- [WARNING] a partly answered sign-off --> FIXED (95986cadc5)
- [NIT] project folder; one or several bank files; unreadable payments --> FIXED (95986cadc5)

#### Iteration 5
**Reviewer model:** opus
- [WARNING] promise and goal promised reminders off the schedule --> FIXED (85edb03e3a)
- [WARNING] how to pay could be invented --> FIXED (85edb03e3a): marked unknown when the files do not show it
- [WARNING] unreadable bank lines never reached the person --> FIXED (85edb03e3a)
- [NIT] bank help claimed every payment is matched --> FIXED (85edb03e3a)

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] how to pay named as unknown in the writer's line --> FIXED (d264e7c3bc)
- [NIT] tolerance unit; bank file dates --> FIXED (d264e7c3bc)

#### Iteration 7
**Reviewer model:** opus
- [WARNING] "you have not excluded" read as excluding a match --> FIXED (1812cf1764)
- [WARNING] a payment fitting several invoices equally forced a pick --> FIXED (1812cf1764): not matched, with candidates
- [NIT] "open" for unknown on an open-invoices list --> FIXED (1812cf1764)

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] currency never compared, so a same-number payment in another currency could be exact --> FIXED (66f9c6058d), checked by the final trial (a EUR payment against a USD invoice came out likely, not converted)
- [NIT] a likely match the person rejects has no way back into the files --> DECLINED: the reviewer offered leaving it as designed; in the final trial the lead itself asks the person to say so and offers a draft. Recorded on kosmos#10411 as a follow-up.

**After review:** three portraits added (avatars/cash-and-collections-lead, -matcher and -writer .webp, 512 by 512, made by PigeonPete from the avatar blocks, checked by eye by both of us), and their ids taken off AWAITING_PORTRAITS. No team text changed.

**Tests:** catalogue 132/132, build --check ok (154 roles, 81 teams). Old board (0.8.51) lists 77, workflowTeams [].
**Trials:** first text, kosmos#10411 comment 7498664832; final text, the comment after it.

#### Iteration (post-review change, 2026-12-07 17:34 CST)
Rebased onto main after kosmos-catalogue#20, #22, #23 and #24. Conflicts resolved by bin/resolve-catalogue-test.py (hardened after the bva rebase): AWAITING_PORTRAITS is main's empty list (this branch ships its three portraits), the workflowTeams list keeps every key. Team file and portraits byte-identical to the reviewed branch. One blind round (Sonnet): no findings; net test change is exactly cash-and-collections joining the list; 134 of 134 pass (exit 0). Old board 0.8.51 lists 77 on this build. Ship: yes.
