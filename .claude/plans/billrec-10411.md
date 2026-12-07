# billrec-10411: Billing Reconciliation workflow team (kosmos#10411 batch 2)

Base: catalogue main after #19 (workflow teams published under `workflowTeams`).

## What
`teams/billing-reconciliation.json`, Money group: the team checks the person's bills against what was delivered; it names each difference and leaves every correction and credit to the person. Members: Oaklynn (lead) and Barrett. Setup: 7 now, 2 later.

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
#9768's method on a made-up job with planted traps, answer key written first, source hashes checked after: kosmos#10411 comment 7497512512.

## Left, not in this branch
- nothing for this team; the portraits are in this branch.

## Weakest premise
That the lead's general role is steered enough by its focus lines on a bill whose layout the trial did not cover.
