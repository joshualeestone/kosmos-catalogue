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
- A cache step in publish.yml. A cached engine is re-hashed on every use (archive hash and the hash of the extracted
  files, since round 1), but the publish job still downloads fresh: it is the one place a wrong engine would cost most.
- Recording "the engine refuses this catalogue" as a declarable state. A refusal is always red.
- An engine from an installed copy: the card forbids it.

## Weakest premise

That the Mac archive's engine stands for what a Windows board lists. The listing code is the same JavaScript, but I did
not run a Windows archive.

## What would change my mind

A release whose engine lists differently by platform, or a published archive being withdrawn from the host (the check
then goes red on every pull request until the pin moves: loud, but it blocks unrelated work).

## Controls

- In the test: this build with its workflow teams moved back into "teams" is red on both engines, naming each team.
- By hand: the commit before kosmos-catalogue#19 (8c9bf3948c), built by its own build.js, lists 80 and is red on both.
