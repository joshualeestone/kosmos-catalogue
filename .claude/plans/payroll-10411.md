# payroll-10411: Payroll Prep workflow team (kosmos#10411 batch 2)

Base: catalogue main after #26 (workflow teams published under `workflowTeams`).

## What
`teams/payroll-prep.json`, Money group: from the period's timesheet export, the last pay run's summary and any change notes, the team checks every person's hours, lists rate changes, possible new starts and leavers, bonuses and leave, and marks each person cleared, to review or open on one review sheet. The person resolves every flag and runs payroll. Members: Lyric (lead) and Zayden (Change Reviewer). Setup: 6 now, 2 later.

## Narrowed from the design page (Gemini)
- The team never runs, submits or exports payroll, works out pay, overtime pay, tax or deductions, or changes a rate or timesheet.
- Bank details and tax IDs are never repeated in anything it writes.
- It contacts nobody but the person.

## Rules held (from #10406 and the card)
- What the files do not show is marked open or unknown, never guessed; no labour, pay, tax or filing rule from memory.
- At most 8 setup questions before Add; every later or optional question has a help line saying what the team does until it is answered, and every answer is used by a focus line.
- Every role is an existing catalogue role; names from the name picker, none reused.
- Released boards are not changed: an old (0.8.51) board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflow-team list (`workflowTeams`).
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method on a made-up two-week period with planted traps (including a routing and account number in a hire form), answer key written first, source hashes checked after: kosmos#10411 comments 7499780260 (first text) and 7500045294 (final text).

## Left, not in this branch
- Nothing.

## Weakest premise
That a person's time clock export carries a rate per person; where it does not, rate changes are found only against the last run and the notes.
