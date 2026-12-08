# modcond-10432: Baron's condition rounds on the five modules (kosmos#10432)

Goal: one blind review round on the unreviewed round-8 fixes of catalogue #44, #49, #52, #53 and #58, with everything it finds fixed and tried, before kosmos#10432 merges.

Finished means: every round's BLOCKER and WARNING fixed, each fix tried on the agent with a planted input, a final blind round with no BLOCKER and no WARNING, npm test and the old-board check green, and a PR with Baron.

Steps:
1. One blind round per module on its last fixes; fix and try.
2. Whole-branch rounds until the cap; blocker fixes reviewed until a round is clean (Baron's rule from #56).
3. Proof file, PR, publish, read the served serial, note the conditions met on kosmos#10432.
