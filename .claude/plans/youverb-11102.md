# youverb-11102: the catalogue refuses a focus line the marketplace cannot turn into "you"

Asked by PigeonPete (Fleet Builders m15184, kosmos#11102); task 72 of Fleet Builders.

## Why

The marketplace page (kosmos web/index.html, branch marketfu-11102) shows a focus line's "the person approves"
to its reader as "you approve", from a fixed list of 43 verbs, MARKET_YOU_VERB. A general "-s" rule was tried
and cut nouns ("asks the person questions" became "asks you question"), so the page keeps the list and leaves
any other word alone. A new verb would then read "you countersigns" until someone adds it to the list.

## What

- build.js: YOU_VERBS, the page's list as a map, each word with its replacement (43, from Pete's file at
  marketfu-11102 a1e674b18b, compared word for word with the page in review).
- youVerbProblems(lines) runs the page's own rewrite on each line (its earlier replacements for "the person you
  name", "straight to the person", "and changes nothing" and "the person's", then its "the person" + adverbs + \w+ pattern, as written
  there) and judges what the page would show after "you":
  - a whole word ending in "s" that is not listed, not in NOT_VERBS and not ending "ss": a list can fix it;
  - a word the page cuts (a hyphen or an apostrophe follows its \w+, as in "doesn't", "co-signs", "logs-in"), or
    text running on with no space ("you’s" from a curly apostrophe, "you nevertheless" from the adverb "never"):
    only rewording fixes it.
  - a listed verb (or "doesn't", "isn't", "hasn't", "wasn't") reached past words a reader skips but the page
    does not (adverbs, any word ending "ly", who, themselves, alone; not exhaustive), up to 5 more after the
    page's own word: the page reads the first of them as the verb and leaves the real one alone ("you also
    approves", "you who approves"); only rewording fixes it. A comma ends the clause ("you, then files it": the
    agent files), except before "who" ("you, who approves"). After any other word a listed word is taken as a
    noun ("the person which files"). The cost: an adjective ending "ly" ("monthly reviews") is refused and the
    line reworded.
- Accepted cost: a plural noun after an object "the person" ("hands the person tasks", "emails the person
  invoices") is refused, since the build cannot tell it from a verb; the author lists it in NOT_VERBS (when it can
  never be a verb) or rewords the line. The real catalogue has none today.
- Known gaps: "the person that approves" ("that" is not skipped, since "tells the person that checks failed" is
  common), and a comma between "you" and its verb ("the person, always, approves").
- Known gap: the page's \w is ASCII, so a word with an accent is cut; not checked (no catalogue copy has one).
- NOT_VERBS: words that are never verbs (reminders, this, its, themselves, and hyphenated nouns whole:
  follow-ups). A word that can also be a verb (questions, details, updates, notes) is never listed: such a line is
  reworded.
- The refusal quotes what the page would show and says which fix applies.
- Applied to every team member's and every module agent's focus lines. The refusal names the word, the line's
  owner, and both lists to update (or reword the line).

## Deliberately stricter than the page

The page hides focus lines starting "Never" and shows only a line's first sentence; the build checks every line and
every sentence, so a later page change that shows more cannot surface a bad line.

## Not in scope
- The opposite error: a listed verb used as a noun after an object "the person" is cut to its base ("hands the
  person checks" shows "hands you check"). Not a third-person verb after "you"; a follow-up for the page.

- The page itself (Pete's branch).
- Role files: roles have no focus lines; the page reads team and module focus only.
- Reading the list from kosmos web/index.html at build time: the catalogue repo does not have the kosmos
  repo. The copy is pinned by a size test; drifting lists are the known weak point.

## Checks

- The real sources pass (no current focus line is refused).
- Unit cases for each case above, each with the page's own output for the line, and lines the page shows well.
- A team member and a module agent are each refused, each mutation-checked red without its call.
