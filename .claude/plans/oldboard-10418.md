# oldboard-10418: ask released boards what they show (kosmos#10418)

## The call

`tools/old-board.js` downloads each engine pinned in `old-boards.json` from the published release, refuses bytes whose
sha256 is not the pin, and runs that engine's own code (in a child process, on a throwaway data folder) on the built
catalogue. What it lists is compared with `old-board/shown-<version>.json`. A difference is red; the declaration is
the pull request's own edit of that file (`--write`), which a reviewer reads as a list of what released boards newly show.

Pins: 0.7.16 and 0.8.51. Measured on every published archive I tried: 0.7.16, 0.7.18, 0.7.19, 0.7.20, 0.7.32, 0.7.36,
0.7.40, 0.7.60, 0.8.30 and 0.8.51 list the catalogue; 0.7.15 has no engine/teamseed and 0.7.14 and older no
engine/catalogue, so there is nothing older to ask. Only app/engine and app/package.json are extracted (22 MB for both).

Built on the hand script of the builder of kosmos#10411 (signing the exact bytes with a throwaway key through the
engine's own useKeyForTest seam).

Each listed team and role carries a 12-hex mark of everything the engine returns for it, so wording is compared too
(review round 1 measured that a changed label, blurb, member title or role label was green without it).

## Rejected

- A separate "declared additions" file naming keys. It would be a second copy of what the shown file already says, and
  it cannot express a changed member list or a removed role. The shown file is the declaration.
- Comparing with the catalogue served at the moment of the check. The check would then change its answer with no change
  to the branch, and fail when the host is slow. The shown files are main's, and main is what is published.
- Trusting anything the cache says about itself. The hash a cached engine must have (its file tree's) is pinned in
  old-boards.json and taken again on every use (round 2 measured that a marker inside the cache could be rewritten).
  With that, publish.yml gets the cache step too, so a slow release host does not block an urgent publish.
- A check that goes red when a newer release than the last pin exists. It would turn every pull request red at each
  promote until someone moves the pin. Adding the pin is written down as a promote step instead (see below).
- Recording "the engine refuses this catalogue" as a declarable state. A refusal is always red.
- An engine from an installed copy: the card forbids it.

Round 2 also measured three things the mark missed (a member's focus, a portrait's hash, the order of roles): the
mark is now over the team as the engine holds it, and roles keep the engine's order.

## Known gap, on purpose

Nothing detects a stale newest pin, and a part of the catalogue that no pinned engine reads is not asked. Both are
named in the README. The burden is real too: most content changes need `--write`. That is the card's ask ("changes
for a released board ... unless the pull request says so"), and the review note in the README says which lines of
the diff deserve a question.

## Weakest premise

That the Mac archive's engine stands for what a Windows board lists. The listing code is the same JavaScript, but I did
not run a Windows archive.

## What would change my mind

A release whose engine lists differently by platform, or a published archive being withdrawn from the host (the check
then goes red on every pull request until the pin moves: loud, but it blocks unrelated work).

## Controls

- In the test: this build with its workflow teams moved back into "teams" is red on both engines, naming each team.
- By hand: the commit before kosmos-catalogue#19 (8c9bf3948c), built by its own build.js, lists 80 and is red on both.
