# oldboard-10418: ask released boards what they show (kosmos#10418)

## The call

`tools/old-board.js` downloads each engine pinned in `old-boards.json` from the published release, refuses bytes whose
sha256 is not the pin (and a cached copy whose files do not hash to the pinned tree), and runs that engine's own code
(in a child process, on a throwaway data folder, with none of the caller's environment) on the built catalogue.

Red only on a difference IN KIND (the PM's narrowing, 2026-12-07 17:31, after I flagged the burden of the wide
version): the engine refuses the file, or a key appears in or leaves what it lists (teams, roles, headings) or moves
heading. Wording, portraits, members and order are not looked at. `old-board/shown-<version>.json` holds keys and
headings only, sorted; a pull request that means to change them runs `--write`, and that rare edit is the declaration.

Rounds 1 and 2 reviewed a wider version (a content mark per team and role). The mark is gone; what those rounds found
about the cache, the download, refusals and the tests stays fixed.

Pins: 0.7.16 and 0.8.51. Measured on every published archive I tried: 0.7.16, 0.7.18, 0.7.19, 0.7.20, 0.7.32, 0.7.36,
0.7.40, 0.7.60, 0.8.30 and 0.8.51 list the catalogue; 0.7.15 has no engine/teamseed and 0.7.14 and older no
engine/catalogue, so there is nothing older to ask. Only app/engine and app/package.json are extracted (22 MB for both).

Built on the hand script of the builder of kosmos#10411 (signing the exact bytes with a throwaway key through the
engine's own useKeyForTest seam).

## Rejected

- A separate "declared additions" file naming keys. It would be a second copy of what the shown file already says, and
  it cannot express a removed role or a moved one. The shown file is the declaration.
- Comparing content (built in rounds 1 and 2, then removed): every author would clear it with one rote command, and a
  check cleared by rote stops being read.
- Comparing with the catalogue served at the moment of the check. The check would then change its answer with no change
  to the branch, and fail when the host is slow. The shown files are main's, and main is what is published.
- Trusting anything the cache says about itself. The hash a cached engine must have (its file tree's) is pinned in
  old-boards.json and taken again on every use (round 2 measured that a marker inside the cache could be rewritten).
  With that, publish.yml gets the cache step too, so a slow release host does not block an urgent publish.
- A check that goes red when a newer release than the last pin exists. It would turn every pull request red at each
  promote until someone moves the pin. Adding the pin is written down as a promote step instead (see below).
- Recording "the engine refuses this catalogue" as a declarable state. A refusal is always red.
- An engine from an installed copy: the card forbids it.

Round 3 (on the narrowed check) measured that a listed team with a member whose role no engine has stayed green: the
engines check that only at Create. The runner now asks each engine's own memberProblem for every listed team, and a
team that is listed but cannot be made is red and cannot be declared.

## Known gap, on purpose

A catalogue role whose key equals one of a release's built-in roles is reported as appearing though that board shows
nothing new (reasoned by round 3, not measured): a possible false red, cleared by declaring it.

Nothing detects a stale newest pin, and a part of the catalogue that no pinned engine reads is not asked. Content is
not compared at all: a reworded role reaches released boards with green checks, which is the narrowing's intent.

## Weakest premise

That the Mac archive's engine stands for what a Windows board lists. The listing code is the same JavaScript, but I did
not run a Windows archive.

## What would change my mind

A release whose engine lists differently by platform, or a published archive being withdrawn from the host (the check
then goes red on every pull request until the pin moves: loud, but it blocks unrelated work).

## Controls

- In the test: this build with its workflow teams moved back into "teams" is red on both engines, naming each team.
- By hand: the commit before kosmos-catalogue#19 (8c9bf3948c), built by its own build.js, lists 80 and is red on both.
