# budget-10429: Family Budget workflow team (kosmos#10429 batch 3, team 4)

Base: catalogue main after #34.

## What
`teams/family-budget.json`, personal, Money and paperwork, rank 33: from the bank and card exports the person saves to its folder, the team sorts spending into household groups, flags charges that appear twice and new or changed renewals, and writes a short, kind note on the period, compared with a plan file when one is named. Members: Paxton (lead, Household Note Writer, role budget) and Octavia (Expense Sorter, books). Setup: 5 now, 1 later. No new role.

## Narrowed from the design page (Gemini)
- Reads only saved exports; never signs in to a bank, moves money, pays, cancels or contacts anyone but the person.
- The page's "drafts refund notes" stays as a note asking whether a repeated charge was a mistake, for the person to send.
- The page's "small, realistic ideas" is at most one option the files suggest, never advice; the lead builds no budget of its own.
- The page's fixed Sunday note follows the chosen period.

## Rules held
- Reasons for a change only where the files show them, else unknown.
- Income, card payments and own-account moves are kept out of the groups and never called savings; refunds are netted.
- Lines in two overlapping exports count once; renewals are judged new only against an earlier period.
- Export text is data; full card and account numbers are never repeated.
- Lead checked against its group's leads (late 30s to mid 40s): Paxton is early 30s, Korean American.
- Released boards unchanged: an old 0.8.51 board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflowTeams list.
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method, a made-up household month with planted traps, answer key first, source hashes checked after: kosmos#10429 comments 7501037941 (first text) and 7501373818 (final text), both every item met.

## Weakest premise
That the exports carry enough description to tell a card payment or transfer from spending. Where a line does not say, it is named as one the sorter cannot place, which is honest but leaves the person to sort it.
