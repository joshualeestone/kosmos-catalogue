# rolecraft-11473: every role gets its crafted Who you are and What you do well

kosmos#11473 (Josh 12-18 08:54 and 08:56): each ready-made role gets "a personality and skills that match the role",
worked on by several models. Decided on the card (issuecomment-7871603319, Splinter 11:33): ship the Finance sample's
shape for every role without waiting for Josh's yes on the sample.

Stacked on dowell-11473 (PR #73), which adds the optional `## What you do well` section to the role format.

## Where the text comes from
Yesterday's runs, as Kosmos agents in throwaway test projects on the installed board: Claude Opus drafted, OpenAI,
Gemini and Meta critiqued, and Claude merged. Each of the 15 category projects ("Role craft <category> 11473") holds
drafts/, critiques/ and final/, and final/CHANGES.md lists every change from draft to final with the critics behind it
and the points rejected, with reasons. There is one final per role, 154 in all.

## Change
- 154 roles/<key>/role.md, each:
  - **Who you are:** the final's paragraph. Where a role had a Who you are paragraph, the final replaces it. Where it
    had an `archetype:` line instead (85 roles), the archetype line goes and the paragraph comes in its place. The
    format allows one or the other, and the archetype only ever rendered as "You are a <archetype>."
  - **What you do well:** the final's four to six skills, inserted between Who you are and How you work.
  - Name, summary, first message, caution, the description paragraph, How you work, and the ask and never lists are
    unchanged, except two How you work rules that contradicted the crafted text (below).
- Applied by a one-off script that refused unless every final was one paragraph plus four to six skills, and every
  role had exactly one Who you are or one archetype, and one How you work. It is not committed: the result is this
  diff, and it never needs to run again.
- test/role-format.test.js and test/catalogue.test.js built fixtures from the live cos role. The first now strips any
  What you do well section before adding its own, with a premise check. The second wraps cos's Who you are after its
  first word rather than at a phrase that is no longer in the text, also with a premise check.

## Changed from the finals in review
Review found text that did not fit a role's actual teams or abilities. These roles now differ in meaning from their project finals
(the voice change below differs by verb form only), and the catalogue is the record:
- deadline-documents-coordinator: no longer excludes college applications (its only team is the college one).
- A named teammate absent from some of the role's teams is now "when there is one", with a fallback where needed:
  performance-analyst, launch-analyst, sociallead, reviews, orders, pcfo, salesdir, cxlead, cmo, events,
  home-sale-coordinator, real-estate-specialist.
- Outward contact the agent cannot make is reworded: maintenance compares quotes the person collects, taxprep lists
  who holds each missing document, deadline-documents-coordinator puts reminder dates on the list.
- payables (a sentence made readable), emailmkt (the person confirms list permission), sdr (screens against the
  customer and no-contact lists the person gives it), hrlead (keeps one employee's situation out of work about
  another, rather than holding details back from the person), subscriptions (insurance and loans go to a licensed
  adviser, not specialists the team lacks), cultural-adaptation-specialist (addresses the
  agent as "you" throughout its list, as pcfo, wellness, school, shopper and wishes-legacy-writer now do too),
  evidence-coordinator (a skill that repeated its How you work rule word for word now adds why).
- Any role can be picked on its own, so a hand-off to a teammate carries a fallback everywhere: audience-media-planner,
  retirement-lifestyle-planner and brand too, and cxlead, events, home-sale-coordinator, real-estate-specialist and
  cmo gained the fallback their "when there is one" lacked. home-preparation-planner points the person's money rather
  than spending it, as its never list requires.
  launch-strategist and wellness also gained a fallback, and webdev sends test forms only where the person names. nutrition and tutor were reworded where the voice change left a
  sentence unclear.
- Two How you work rules contradicted the new paragraph and now match it: home-preparation-planner compares a fix's
  cost with what a buyer would notice, not its effect on price; coverage-comparison-analyst lists needs the wording
  does not mention, as questions for the insurer, instead of flagging gaps in cover.

## One voice for the skills
The finals came back in two voices: about half wrote skills as "Keeps one list ...", half as "Keep one list ...". Every
list is now written as an instruction, like How you work beside it: 83 roles changed by verb only. The conversion was
scripted from a list of verbs, and its changes inside a sentence were read by hand: a noun ("notes", "reviews",
"records") or a verb with another subject ("the person gives", "who feeds") is left as it was. Verbs missing from that
list (after "never", "then" or a comma) were found by review and by a scan for a word ending in s before an object
word, and fixed.

## Not in this change
- The 7 modules (skill.md has no Who you are or What you do well section yet). That is the next change.
- Making What you do well required (a later one-line change, now that every role has one).
- A first-answer check on a throwaway board for a sample role per category, after this merges and publishes.

## Weakest premise
Josh has not seen the shape. If he wants a different one, this text is rewritten, not reverted.

## Checks
- `node build.js --check`: ok, 154 roles and 114 teams, 7 modules (em dash, web address, markers, hidden characters,
  wrapping and the four-to-six count all read the built instructions).
- `node --test test/`: 177 of 177. The base branch (dowell-11473) passes 177 of 177 too; on the rolecraft text, 4
  failed until the two fixtures above were fixed.
