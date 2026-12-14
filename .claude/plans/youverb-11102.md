# youverb-11102: the catalogue refuses a focus line the marketplace cannot turn into "you"

Asked by PigeonPete (Fleet Builders m15184, kosmos#11102); task 72 of Fleet Builders.

## Why

The marketplace page (kosmos web/index.html, branch marketfu-11102) shows a focus line's "the person approves"
to its reader as "you approve", from a fixed list of 43 verbs, MARKET_YOU_VERB. A general "-s" rule was tried
and cut nouns ("asks the person questions" became "asks you question"), so the page keeps the list and leaves
any other word alone. A new verb would then read "you countersigns" until someone adds it to the list.

## What

- build.js: YOU_VERBS, a copy of the page list's words (43, from Pete's file at marketfu-11102 a1e674b18b).
- youVerbProblems(lines): the word right after "the person" (past any run of always, sometimes, perhaps, usually,
  never, as the page skips them), read whole with hyphens, when it ends in "s" and is in neither YOU_VERBS nor
  NOT_YOU_VERBS. Every occurrence is reported, with its adverbs.
- NOT_YOU_VERBS: plural nouns that follow an object "the person" ("sends the person reminders"); the page leaves
  them alone and they read well. Only words that cannot also be verbs go there ("updates" and "notes" cannot).
- Applied to every team member's and every module agent's focus lines. The refusal names the word, the line's
  owner, and both lists to update (or reword the line).

## Deliberately stricter than the page

The page hides focus lines starting "Never" and shows only a line's first sentence; the build checks every line and
every sentence, so a later page change that shows more cannot surface a bad line.

## Not in scope

- The page itself (Pete's branch).
- Role files: roles have no focus lines; the page reads team and module focus only.
- Reading the list from kosmos web/index.html at build time: the catalogue repo does not have the kosmos
  repo. The copy is pinned by a size test; drifting lists are the known weak point.

## Checks

- The real sources pass (no current focus line is refused).
- Unit cases: an unlisted verb, adverb runs, a hyphenated verb, two occurrences, listed verbs, listed nouns, a
  bare adverb, non-s words and the possessive.
- A team member and a module agent are each refused, each mutation-checked red without its call.
