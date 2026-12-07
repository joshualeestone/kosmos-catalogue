# expense-10411: Expense Review workflow team (kosmos#10411 batch 2)

Base: catalogue main after #22 (workflow teams published under `workflowTeams`; #20 emptied AWAITING_PORTRAITS).

## What
`teams/expense-review.json`, Money group: the team checks expense claims against each receipt and the written policy, marking each line within policy or needing a look; the person decides every flagged line and every repayment. Members: Calvin (lead) and Blair. Setup: 6 now, 2 later.

## Rules held (from #10406 and the card)
- The team reads, matches and drafts; a person decides, posts, pays and sends. It contacts nobody but the person.
- What the files do not show is marked unknown or open, never guessed.
- At most 8 setup questions before Add; every later or optional question has a help line saying what the team does until it is answered, and every answer is used by a focus line.
- Every role is an existing catalogue or built-in role; names from the name picker, none reused.
- Released boards are not changed: an old (0.8.51) board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflow-team list (`workflowTeams`).
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method on a made-up job with planted traps, answer key written first, source hashes checked after: kosmos#10411 comments 7497791463 and 7498200327.

## Left, not in this branch
- nothing for this team; the portraits are in this branch.

## Weakest premise
Round 8's finding was checked by the final trial, not by a ninth review round.
