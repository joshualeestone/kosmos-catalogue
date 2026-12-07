# wfteams-10403: workflow teams out of "teams" (kosmos#10403, Splinter's catalogue hold 2026-12-07 15:55 CST)

## Why

Catalogue main (8c9bf39, after #18) builds 80 teams in one `teams` list, 3 of them with a workflow block. Boards
before the marketplace (0.8.51 and older) list `teams` as their Create a Team menu, so the next successful publish
would show Accounts Payable, Month-End Close and Sales Lead Generation to every user, before Josh has seen them and
with no marketplace switch. Splinter put a merge hold on catalogue main until a published catalogue lists exactly
today's 77 on an old board.

## Call

`build.js` puts a team with a workflow block in a second top-level list, `workflowTeams`, and every other team in
`teams`. 0.8.51's `shapeProblem` checks only version, serial, groups, roles and teams and ignores other top-level
keys (Mona measured it), so old boards list 77 and refuse nothing. The marketplace board (kosmos branch
marketfields-10403) reads both, guards the new key, and lists workflow teams only while the person's switch is on.

Also: the build summary counts both lists, the portraits of both are published, and check-deploy hashes both.

## Rejected

- A marker field old boards skip: 0.8.51 has no such skip, so every old board would list them.
- Dropping the workflow teams from the build until the marketplace ships: hides work Kitty and Mona have to test
  against, and the marketplace board would need a second catalogue.
- Raising `version` to 3: old boards refuse a version they do not know, so every old board would lose all 77 teams.

## Proof (Kitty's script, the installed 0.8.51 engine, each catalogue signed with a throwaway key)

- this branch's build: 77 listed, no workflow team, accounting present
- catalogue main 8c9bf39's build: 80 listed, all three workflow teams (the control: the same check can see them)

## Weakest premise

That no board between 0.8.51 and the marketplace build reads every top-level key. Kitty's and Mona's reads of the
engine say none does; the marketplace board's own tests (kosmos half) add the third arm Splinter asked for: with
the switch off it lists the same 77 and shows no workflow team anywhere.
