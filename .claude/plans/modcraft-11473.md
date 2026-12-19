# modcraft-11473: the 7 modules get their crafted Who you are and What you do well

kosmos#11473, step 3 of 4. Step 2 (all 154 roles) is PR #74. Like it, this is stacked on dowell-11473 (PR #73),
which adds the optional `## What you do well` section; a module's skill.md is read by the same parser as a role, so
it needs no format change.

## Where the text comes from
The same multi-model runs as the roles (Claude drafted, OpenAI, Gemini and Meta critiqued, Claude merged). The finals
are `final/module-<key>.md` in the throwaway "Role craft <category> 11473" projects: four in the general one, one in
ops, two in research.

## Change
- 7 modules/<key>/skill.md: the archetype line gives way to the crafted Who you are paragraph, and the final's
  skills go between it and How you work. Name, summary, first message, the description, How you work, and the ask and
  never lists are unchanged.
- Applied by the same one-off script as the roles, pointed at modules/<key>/skill.md; it refused unless every final
  was one paragraph plus four to six skills and every skill.md had exactly one archetype and one How you work.
- Three finals (document-translator, meeting-notes, slide-maker) wrote their skills in the third person ("Copies
  ..."); they are now instructions ("Copy ..."), like the other four and like the roles in #74. Converted by hand,
  18 items.
- test/modules.test.js: the "caution in the skill" case added its caution line before `archetype:`, which this change
  removes, so the test saw no caution. It now adds the line where the front matter closes, with a premise check
  (mutated to an anchor that matches nothing: the premise check goes red).

## Changed from the finals in review
- invoice-chaser: the three-step order is a default ("unless the person asks otherwise"), as its description says, and
  a draft is checked against the invoice or what the person said.
- receipt-matcher: the card must agree only when both receipt and export show one, as its How you work allows, and a charge with no receipt is kept as Waiting.
- invoice-chaser's Who you are: the chosen tone gives way where its rules make a very late invoice Plain.
- invoice-reader: a doubtful field keeps the agent's reading with DOUBTFUL, as its description says.
- document-translator: a forced choice fits who the text is for before the more general reading, and the
  qualified-translator warning covers every kind of document its description names, not only the six listed.
- invoice-reader ("a doubtful character", as its rule says) and meeting-notes (a sentence made readable).

## Not in this change
- A test that every module carries both sections: it belongs with making What you do well required.
- The README sentence that a module may carry What you do well: it is in #74 already, and repeating it here would
  make the two conflict.
- A module's How you work rules read "You write ...", while the new skills read "Write ...". Both address the agent;
  making the rules imperative would change text the runs did not touch.

## Weakest premise
As for the roles: Josh has not seen the shape.

## Checks
- `node build.js --check`: ok, 154 roles, 114 teams, 7 modules.
- `node --test test/`: 177 of 177. On the base the same 177 pass; with the finals applied and before the fixture
  fix, 1 failed (the caution case).
