# collect-10411: Cash and Collections workflow team (kosmos#10411 batch 2)

Base: catalogue main after #19 (workflow teams published under `workflowTeams`).

## What
`teams/cash-and-collections.json`, Money group: the team checks payments in the bank file against open invoices, and drafts kind reminders for overdue ones on the person's schedule; the person confirms every match, applies the cash and sends every reminder. Members: Cataleya (lead), Tristan and Winter. Setup: 6 now, 2 later.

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
#9768's method on a made-up job with planted traps, answer key written first, source hashes checked after: kosmos#10411 comments 7498664832 and 7499071622.

## Left, not in this branch
- the three portraits (PigeonPete is making them; the ids are on AWAITING_PORTRAITS); and the round 8 follow-up on a rejected likely match (on #10411).

## Weakest premise
That the person tells the team when they reject a likely match; nothing in the files carries it (round 8's NIT, on #10411).
