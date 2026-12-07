# apteams-10406: marketplace slice D, the first three workflow teams (kosmos#10406)

Base: setupfields-10405 (Mona's per-question asked / optional / default), on catalogue main with April's slice A workflow block. Times from date.

## What
Three catalogue teams, each a lead plus four specialists, in the existing team format, each with a `workflow` block:
- `teams/accounts-payable.json` (Money, rank 49): reads, matches and routes supplier invoices; a person approves, posts and pays.
- `teams/month-end-close.json` (Money, rank 50): drafts month-end entries, reconciliations and variance notes; a person approves, posts and signs.
- `teams/sales-lead-generation.json` (Marketing and sales, rank 51): sourced briefs, the right people to reach, draft first emails; a person sends.

Every role is an existing catalogue or built-in role; no new role. Names chosen with lib/names.js's own checks.

Each team asks 8 setup questions before Add and the rest later, in conversation; optional only where a help line says what the team does with no answer; no defaults.

## Rules held (Splinter's, on the card)
- First version reads, matches, drafts and routes; a person posts, pays, sends and signs. The "not allowed" lists carry over in meaning.
- No invented numbers: thresholds are setup questions, and each help line says what the team does with no answer.

## Tests
- `test/catalogue.test.js`: April's workflow tripwire now names exactly the slice D teams (control: a workflow on another team turns it red).
- `AWAITING_PORTRAITS`: the 15 member ids with no portrait yet (#10407); the #6257 portrait test skips exactly those, and a new test fails if a listed id gets a portrait or stops being a member (control: an empty .webp turned it red).

## Tried
Each team made on a sandboxed board through `/api/teams/seeded/<key>` and its specs route, then run by #9768's method on a made-up job with planted traps. Results on kosmos#10406 (comments 7495870916, 7495995863, 7496222757).

## Left, not in this branch
- The 15 portraits (#10407).

## Weakest premise
That a lead whose role text is a general one (Bills and Invoices Clerk, Head of Sales) is steered enough by its team focus lines. The trials say yes for these jobs; a different provider or a longer job may not.
