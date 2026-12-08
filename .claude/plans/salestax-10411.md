# salestax-10411: Sales Tax Prep workflow team (kosmos#10411 batch 2)

Base: catalogue main after #28 (workflow teams published under `workflowTeams`; the old-board check runs in CI).

## What
`teams/sales-tax-prep.json`, Money group: from the period's sales exports and any rate table, the team sorts sales and refunds by place, keeps fees apart, drafts one workpaper per place set up with totals traced to the sales behind them, and lists what needs a look. Members: Mabel (lead, Workpaper Builder) and Preston (Intake Clerk). Setup: 6 now, 2 later. No new role: `taxprep` and `books` are already in the catalogue, so nothing is added under old-board/.

## Narrowed from the design page (Muse)
- "Builds each filing" and "save or send" become a draft workpaper per place.
- Rates, rules and due dates come only from the person's files; the team never looks one up, files, pays, sends or says what is owed.

## Rules held (from #10406 and the card)
- What the files do not show is marked unknown or listed to check, never guessed.
- At most 8 setup questions before Add; every later or optional question has a help line saying what the team does until it is answered, and every answer is used by a focus line.
- Every role is an existing catalogue role; names from the name picker, none reused.
- Released boards are not changed: an old (0.8.51) board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflow-team list (`workflowTeams`).
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method on one made-up month in made-up places (so no real rate could come from memory), answer key written first, source hashes checked after: kosmos#10411 comments 7499984842 (first text) and the final-text comment after it. The card allowed this team to ship as not ready; the trial showed it is useful from files alone.

## Left, not in this branch
- Nothing.

## Weakest premise
That a store export carries the place on each line; where it carries only a ship-to address, every line lands on the to-check list until the person maps addresses to places.
