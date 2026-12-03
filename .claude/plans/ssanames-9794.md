# ssanames-9794: prebuilt-team names from the top 500 U.S. names (kosmos#9794)

## Finished looks like
Every member of every prebuilt team has a first name from names-us.json (the top 500 female and male U.S. names by total births, 2015 to 2024, copied from Kosmos's tools/names-us.json) of the portrait's presentation, no member has a skipped name or a spelling of one, and test/names.test.js enforces the README's rules, so a later edit that breaks one fails CI.

## Rules (Josh, 12-03: no two agents in one team share a first letter or sound alike)
- A team: no two members share a first letter or first sound, end the same way, or have the same consonants.
- The catalogue: no two members' names are spellings of one name (one coarse sound key, or the same consonants from the same first sound). A short form or another language's form is a different name and may appear in another team.
- Never a name on the skip list, however spelled.

## Changes
- lib/names.js (rules), test/names.test.js (members keep them; pairs each rule alone catches; controls), names-us.json (copy), README "A team" and file table.
- teams/*.json: "name" lines only. Kept names that already fit (31); others get a free pool name of the same presentation, preferring one that fits the portrait's heritage.

## Order
Merge after kosmos PR #9804, which adds tools/names-us.json that the README points to.

## Weakest premise
The sound key is hand-built, not a phonetic library. Seven blind reviews found its holes and each named pair is now a test; a spelling family no reviewer thought of could still pass. The catalogue is checked whole on every change, so such a pair shows up as a one-line rename when someone notices.
