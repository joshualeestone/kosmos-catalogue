# pinwatch-10418: the old-board check notices a stale newest pin (kosmos#10418, follow-up)

The PM's ask (2026-12-07 18:00): the pin's upkeep must not live in a README and somebody's memory. The check reads
the served production pointer; when production is newer than the newest pin it prints the one command that adds the
pin; a warning for the first 3 days, red after. A pointer that cannot be read is a warning, never a pass dressed as
a check and never a red on somebody else's pull request.

## The call

- `node tools/old-board.js --pins`, a step of test.yml after the tests. In GitHub Actions a warning is an annotation
  on the run (`::warning`), so it is seen without opening the log; red is exit 1.
- `node tools/old-board.js --add-pin`, the one command: it reads the pointer, downloads and verifies the release,
  measures the tree hash, appends the pin and writes the shown files. The shown files are written first, from the
  pins as they will be, so a release whose engine cannot run leaves old-boards.json untouched.
- **The grace: 3 days, counted from the release's own build time** (the manifest's built.at, accepted only when the
  manifest names the pointer's version and sha256). Measured: the host's Last-Modified on the pointer and on the
  archives is the cache's time, not the promote's (five archives uploaded months apart all read today's date), so
  no promote time can be read from the host. A release is built some hours before it is promoted, so the warning
  window is a little shorter than 3 days from promote. With no trustworthy date the verdict stays a warning.

## Rejected

- Remembering "first seen newer" in the Actions cache. A cache is per branch and is evicted; a pull request would
  start its own clock, and the grace would differ by who ran first.
- Reading the release's date from the app repository's commits. A second repository and a token for a date the
  release already carries.
- Putting the watch in publish.yml. A stale pin would then hold back an urgent catalogue fix.
- Making the watch a test in test/. A test that reads a live pointer makes `node --test test/` change its answer with
  no change to the branch; the step is separate and says which of three things happened.

## Weakest premise

That built.at is close enough to the promote. A release cut and then held for more than 3 days before promote goes
straight to red on the day it is promoted. The red names its one command, and that case is rare; if it bites, the
grace should count from the first run that saw it, which needs somewhere to remember.

## What would change my mind

The host starting to serve a real promote time (a field in the pointer): the grace should then count from that.
