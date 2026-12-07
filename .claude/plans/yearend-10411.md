# yearend-10411: Year-End Close workflow team (kosmos#10411 batch 2)

Base: catalogue main as of the PR (workflow teams published under `workflowTeams`).

## What
`teams/year-end-close.json`, Money group: the team ties out each month of the person's financial year where the files allow, drafts the year-end adjustments the files show, ties sales tax to the returns the person names, totals each contractor's payments, and orders it all into a draft binder for the person's accountant. It posts, files and sends nothing; the person approves every change and shares the binder. Members: Sutton (lead), Maximus, Cassidy, Paul and Jennifer. Setup: 7 now, 2 later.

## Narrowed from the design page (Gemini)
- Sales tax uses only rates, rules and dates in the person's files, never says what is owed and files nothing.
- Contractor totals prepare no tax form (the page said "drafts forms").
- The binder is a draft until the person approves it, and the person shares it.

## Rules held (from #10406 and the card)
- The team reads, ties out and drafts; a person decides, posts, files and sends. It contacts nobody but the person.
- What the files do not show is marked unknown or open, never guessed.
- At most 8 setup questions before Add; every later or optional question has a help line saying what the team does until it is answered, and every answer is used by a focus line.
- Every role is an existing catalogue or built-in role; names from the name picker, none reused.
- Released boards are not changed: an old (0.8.51) board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflow-team list (`workflowTeams`).
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method on a made-up FY 2025 with planted traps, answer key written first, source hashes checked after: kosmos#10411 comments 7499276062 (first text) and 7499706856 (final text).

## Left, not in this branch
- Nothing.

## Weakest premise
That a person's ledger export names its bank and card accounts plainly enough for the lead to tell them from the rest; the trial's ledger did, a real one may not.
