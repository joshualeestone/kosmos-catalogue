# marketfields-10403: slice A of the marketplace, catalogue half (kosmos#10403)

Josh's go 2026-12-07 14:20 CST. Changed by him at 14:23 (card comment 7495064615: no fourth tile, Team opens the
marketplace) and refined at 14:28 (comment 7495195639: NOT two shelves; one marketplace sorted by category, a
"Workflow included" tag, a filter and a featured row). Times from date.

## What this PR does

1. `group-looks.json` (new source file): every team heading in team-groups.json gets exactly one look, an `icon`
   and a `colour`, each a NAME from fixed lists in build.js (GROUP_ICONS, GROUP_COLOURS). Published as
   `groupLooks` beside `teamGroups`. The board maps names to its own art and light/dark colours, so the catalogue
   never carries a picture, a colour value or an address.
2. An optional per-team `workflow` block: `{ promise, setup: [1..40 {key, ask, help?, choices?}], featured? }`.
   Having it is the "Workflow included" tag; `featured: true` puts the team in the top row. Category stays the
   team's existing `group`. Carried into the entry only when well formed, so the existing em dash, marker,
   hidden-character and outward guards read it as team text.
3. The source reader, the importer (copy, uncommitted check, undo line) and the README know the new file.

No team carries a workflow yet, so the published catalogue changes only by gaining `groupLooks`. Whether older
boards accept the new keys (top-level `groupLooks`, and a per-team `workflow`) is tested on the board side, in the
kosmos PR of this slice, against today's engine/catalogue.js check: a signed catalogue carrying both must load.
No catalogue with a workflow block is published before that test is on main.

## Rejected

- Shelves (departments / ready): replaced by Josh's 14:28 refinement.
- A free sections list (market-sections.json): the refinement leaves category as the only sort, plus a featured flag.
- Looks inside team-groups.json: older boards read teamGroups' exact shape; a sibling key is safer.
- Colour values or picture files in the catalogue: a name the board maps keeps light and dark mode the board's job
  and keeps addresses out of signed text.

## Weakest premise

That 40 setup questions per team is the right ceiling (the contributor's workbooks are the test in slice D; a
one-line change). Second: that the board will have art for all 16 icon names; slice B may trim the list.

## Tests

121 pass (`node --test test/`), `node build.js --check` ok. Mutations: carrying a malformed block into the entry
turns one test red; dropping the icon/colour list check turns one red.
