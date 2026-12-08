# pinwatch-10418: the old-board check notices a stale newest pin (kosmos#10418, follow-up)

The PM's ask (2026-12-07 18:00): the pin's upkeep must not live in a README and somebody's memory. The check reads
the served production pointer; when production is newer than the newest pin it prints the one command that adds the
pin; a warning for the first 3 days, red after. A pointer that cannot be read is a warning, never a pass dressed as
a check and never a red on somebody else's pull request.

## The call

- `node tools/old-board.js --pins`, a step of test.yml after the tests. In GitHub Actions a warning is an annotation
  on the run (`::warning`), so it is seen without opening the log; red is exit 1.
- `node tools/old-board.js --add-pin`, the one command. It refuses a release that is not newer than the newest pin,
  and refuses while the check is red for the engines already pinned (so the new listing is never taken from a
  checkout with an undeclared change). Then it downloads and verifies the release, measures the tree hash, asks the
  new engine, and writes that engine's shown file ONLY, then old-boards.json. An engine that cannot run, or lists a
  team it cannot make, leaves both untouched.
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
  no change to the branch, and publish.yml runs that folder. No test here reads the real pointer: they serve
  stand-in pointers from a local port. (Round 1 found one that did; it is gone.)

## The pins do not grow (round 5)

A pin within 3 days of every production release, appended forever, would add a 60 MB download and an engine run to
every test and publish run, and a colder cache each time. The call: a pin added by --add-pin is marked rolling, and
the command keeps the two newest rolling pins (production, and the release before it, which boards are still
leaving) and removes older ones with their shown files. Hand-written pins (0.7.16, 0.8.51) have no mark and stay.
Steady state: four engines. Rejected: keeping only production (boards do not all update the same day); keeping
every release (the cost above). Weakest premise of this call: that a release between 0.8.51 and the one before
production lists nothing in kind that those two do not. Measured for today's catalogue: ten releases from 0.7.16
to 0.8.51 list the same keys.

## Known, and left

- `--add-pin` runs a release on the word of the served pointer, before a person has reviewed the pin. That is the
  trust every installed board's updater places in the same pointer; the engine runs in a scratch folder with none
  of this account's environment, as every pinned engine does.
- `--add-pin` downloads the archive twice (once to measure the tree, once into the cache). A one-off command.
- During the 3 warning days the signal is an annotation on a green run. The pin's owner (CI's lane) is the reader;
  everybody else first meets it as the red on day 3, which names its command.
- Red arrives on every open pull request with no commit of theirs. That is the ruling's "red after that"; the fix
  is one small pull request on main, and the others then bring main in (a re-run alone reads the old merge; the
  red says so).
- If the new release cannot be asked at all (the runner cannot drive its engine), `--add-pin` fails. Round 2 found
  the red could then be cleared by no pull request, the repair included. The way out is a reviewed entry under
  `notAsked` in old-boards.json (version and why): a warning for that version only, which says boards on it are
  not covered. It is a visible, committed admission, not a switch.
- A release whose build time cannot be read is a warning for as long as that lasts; it says why, and it never
  turns red. That is the ruling's "cannot be read is a warning", applied to the date as well as the pointer. It
  means a change in the manifest's shape brings back the unseen stale pin, with only an annotation to show it.

- A notAsked entry has no clock: it is a warning for as long as production stays on that release. Its warning
  names the command, and the entry only validates while it names a release newer than every pin, so it cannot
  outlive the pin that replaces it. Round 3 asked for an expiry; a date in a committed file would need the same
  hand upkeep this change exists to remove.
- A release re-cut under a version already pinned (same number, other bytes) reads "current". Releases are not
  re-cut under a number; the pinned sha256 would refuse the download on a cold cache.
- The command line's last hop (verdict to exit code) and the workflow step are held by tests that read the source
  and the workflow file, since a spawned --pins would read the live pointer. They catch a removed line, not an
  edit made to defeat them (round 5 showed two).
- --add-pin vouches only for the engines already pinned; a change only the new release would list is not seen.
  So it is run on main, and its texts say so. Nothing enforces which checkout it runs in.

## Weakest premise

That the release manifest keeps giving a build time this check can read (see the last line above): with none, the
watch can never go red. Second: that built.at is close enough to the promote. A release cut and then held for more
than 3 days before promote goes
straight to red on the day it is promoted. The red names its one command, and that case is rare; if it bites, the
grace should count from the first run that saw it, which needs somewhere to remember.

## What would change my mind

The host starting to serve a real promote time (a field in the pointer): the grace should then count from that.
