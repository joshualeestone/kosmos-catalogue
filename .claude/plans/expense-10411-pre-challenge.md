---
pre_challenge: true
method: challenge-loop
branch: expense-10411
diff_hash: cd1cf651547709c7b24422b375eaba07ce50ff2a4b569d3a36e0f7500704cdc6
validation: passed
subdir_audit: passed
timestamp: 2026-12-07T22:33:50Z
iterations: 8
converged: true
---

## [CHALLENGE-LOOP] Summary

**Iterations:** 8 (the cap)
**Converged:** Yes, by the cap rule: no round found a BLOCKER. Round 8's single WARNING was fixed with the reviewer's own text and then checked by a full trial on the final text, not by a 9th review round.

Every round was a fresh blind reviewer on the whole branch, nothing pre-cleared. Shas below are after the rebase onto kosmos-catalogue#19 where they exist; rounds 1 and 2 were fixed before it.

### Per-Iteration Breakdown

#### Iteration 1
**Reviewer model:** opus
- [BLOCKER] two lead lines disagreed on lines with no receipt (always flagged vs the setup list) --> FIXED: missing receipts follow the setup list
- [WARNING] lead lines disagreed on who a flag goes to --> FIXED: flags are for the setup reviewer's decision; the team contacts nobody else
- [WARNING] other currencies could be totalled or compared to the review amount --> FIXED

#### Iteration 2
**Reviewer model:** sonnet
- [WARNING] review-amount help disagreed with the lead when blank --> FIXED
- [WARNING] no-policy-file case unstated in help and focus --> FIXED
- [WARNING] promise "every line read" false for an unreadable receipt --> FIXED
- [NIT] blurb "you decide" although a reviewer can be named --> FIXED
- [NIT] lead had 8 focus lines --> PARTLY FIXED (7); siblings carry 3 to 5, not 1 to 3 as stated

#### Iteration 3
**Reviewer model:** opus
- [WARNING] nothing stopped the team contacting the reviewer --> FIXED; summary line restored to the siblings' exact text
- [WARNING] no-policy fallback in help but not in focus --> FIXED
- [NIT] foreign currency vs the review amount unstated --> FIXED
- [NIT] stale test message --> FIXED

#### Iteration 4
**Reviewer model:** sonnet
- [WARNING] blank currency left two lead lines without a meaning --> FIXED (an unclear currency is listed, never compared)
- [NIT] reader's hair description repeated a sibling's word for word --> FIXED

#### Iteration 5
**Reviewer model:** opus
- [WARNING] optional policy file made the promise false when blank --> FIXED (103696716e): the policy file is required
- [WARNING] the review amount's currency never asked --> FIXED (103696716e)
- [NIT] currency help read as conversion --> FIXED (103696716e)

#### Iteration 6
**Reviewer model:** sonnet
- [WARNING] an over-amount line was a third state (within policy yet listed) --> FIXED (5aa3f146d4)
- [NIT] receipts no claim used were promised by the lead but produced by no member --> FIXED (5aa3f146d4)

#### Iteration 7
**Reviewer model:** opus
- [WARNING] no rule for an unreadable policy file or a line no rule covers --> FIXED (05045158ab)
- [WARNING] no-receipt list could contradict what the policy itself allows --> FIXED (05045158ab): the list adds to the policy
- [NIT] purpose promised a rule for every line --> FIXED (05045158ab)

#### Iteration 8
**Reviewer model:** sonnet
- [WARNING] a receipt that differs from its claimed line was never routed to the person --> FIXED (826f34f979)

**After review:** two portraits added (avatars/expense-review-lead.webp and -reader.webp, 512 by 512, made by PigeonPete from the avatar blocks, checked by eye by both of us), and their ids taken off AWAITING_PORTRAITS. No team text changed.

**Tests:** catalogue 132/132, build --check ok (154 roles, 81 teams, 4 of them with a workflow). Old board (0.8.51) lists 77, workflowTeams [].
**Trials:** three, #9768's method, same inputs and answer key: on the first text (kosmos#10411 comment 7497791463), after round 4, and on the final text after round 8. Every trap caught in all three; sources unchanged each time.
