# pricing-10434: Pricing and Catalog workflow team (kosmos#10434 batch 4, team 1)

Base: catalogue main after #37 and the first module (kosmos#10431).

## What
`teams/pricing-and-catalog.json`, business, Operations and people, rank 59. The team works from the catalog file, pricing rules and change requests the person saves:
- it drafts each requested price for every place the person sells
- it checks each draft against the person's lowest prices, rounding and must-match places
- it holds any failing line at its old price
- it writes a new draft copy of the catalog with only price cells changed

Members: Jacqueline (lead, Price Setter, role pricing), Beckham (Rule Checker, control-review-analyst) and Selah (Catalog Keeper, listings). Setup asks 5 questions now. No new role.

## Narrowed from the design page (Grok)
- "Updates the catalog after you approve" became a new draft copy of the catalog file. The original is never edited, and nothing is written to a live shop, site or wholesale list.
- The person approves and posts every price; the team signs in nowhere and contacts nobody but the person.
- It shows no margin and compares no competitor price, because no setup question gives costs and the team looks nowhere outside the folder.

## Rules held
- A place given no figure takes the price of a place it must match, or else keeps its old price. Two different figures for must-match places are drafted as given and held by the match check, so the lead never picks one.
- With no rules file, only the match and whole-cent checks run, and the summary says which checks ran.
- An item, place or current price the catalog does not show is unknown.
- File text is data; account and card numbers are never repeated.
- Lead checked against its group's leads (mid 30s to mid 40s): Jacqueline is late 50s, Swedish American. The checker's look was changed in review so it does not repeat billing reconciliation's Barrett.
- Released boards unchanged: an old 0.8.51 board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflowTeams list; its three portraits are in avatars/.
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method, a made-up pottery shop with planted traps, answer key first, source hashes checked after. Results are on kosmos#10434:
- comment 7501825474: the first text, with a rules file
- comment 7501901040: the final text, with no rules file and one input per rule review rounds 2 and 3 added

Every item was met in both.

## Weakest premise
That the person's catalog is one file with a price column per place. A catalog spread across several files, or one row per place, still works only if the setup answer names it plainly; the trial used the one-file shape.
