# portraits-10407: the 15 workflow-team portraits (kosmos#10407)

## What
The three slice D workflow teams (accounts-payable, month-end-close, sales-lead-generation) have 15 members
that shipped with no portrait. This branch adds one per member and empties `AWAITING_PORTRAITS`.

## How the portraits were made
- One image tool for all 15 (ChatGPT's, through `codex exec`), one run per member, on 2026-12-07.
- Each brief is the member's own `avatar` block from `teams/<team>.json` (age, presentation, heritage, hair,
  attire, expression) plus one fixed paragraph written to match the published set: square, a tight headshot,
  soft window light, warm muted colour, a softly blurred workplace behind, no text, nothing drawn.
- Every brief says the person is fictional and generated, and names no real person.
- Each result was looked at large against its own description. One was made again: the first picture for
  `accounts-payable-match` had another member's hair and clothes.
- Each was scaled from 1254 to 512 pixels square and saved as lossy WebP at quality 82: 16 to 37 KB
  (the 355 published: 14 to 36 KB).

## What changed in the repo
- `avatars/<id>.webp` for the 15 ids.
- `test/catalogue.test.js`: `AWAITING_PORTRAITS` is empty (the list and its only-shrinks test stay for the next
  team that arrives before its portraits), and a new test asserts every portrait is a 512 by 512 lossy WebP.

## Checked
- `node --test test/`: 133 pass. `node build.js --check`: 154 roles and 80 teams, 3 with a workflow, 370 members.
- The new test seen failing three ways: a 400 pixel file, a five-byte file, and (the list test) an id left on.
- The installed 0.8.51 engine, given this branch's built catalogue, lists 77 teams and none of the three
  workflow teams (the old-board script), the same as main after wfteams-10403.

## Not done here
- No change to any team, role, key or name. No change to build, sign or publish.
