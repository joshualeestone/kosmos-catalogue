# personsteps-11093: where the person signs off, for every workflow team (kosmos#11093)

## Why
Josh wants each team's map to show what every agent does AND where he signs. PigeonPete found 32 of the 37 workflow teams carry their human step only in the blurb, so their swim lanes had no You lane. Splinter (12-14 11:34) gave this to Mona Lisa: person steps in the catalogue, one PR, field agreed with PigeonPete first, judgement calls named.

## The field (agreed with PigeonPete, m15127 and m15128)
`personSteps`, beside `flowOrder` in each workflow team file: a list of `{ from, does, what, named }`.
- `from`: the member slot whose work waits for the person; the gold box sits under that agent's step.
- `does`: approve, post, send, sign, decide, pay, file, publish or book. PigeonPete proposed the first five; pay, file, publish and book were added because the blurbs use them (accounts-payable, sales-tax-prep, content-calendar, trip-planner).
- `what`: 1 to 60 characters, said to the reader; the box's small line.
- `named`: true when a setup question lets the person hand it to someone they name; the You lane then says "or whoever you name".
build.js refuses what the engine would drop (unknown slot or verb, a bad `what`, a non-boolean `named`, an extra key, a repeat, an empty list, the field on a team with no workflow), as flowOrder does. All 37 workflow teams carry it, not only the 32, because the page uses it as the only gold-box source wherever present.

## How each step was chosen
From the team's own blurb ("you approve, post and pay"), promise and setup questions; `from` is the agent whose output the person acts on; entries follow flowOrder.

## Judgement calls
- Words the verb list lacks: "launch" (ad-campaign-ops) and "run payroll" (payroll-prep) are written as approve, with the act in `what` ("each launch sheet, then launch it yourself", "each flag, then run payroll yourself"); "apply the cash" (cash-and-collections) as post; "assign, reply and close" (bug-triage) as decide; "order and set up" (new-hire-onboarding) as approve.
- Teams whose blurb names no sign-off get one honest decide step rather than none, because an empty You lane would read as "this team never waits for you": family-budget ("any change to your spending"), budget-vs-actual, on-call-summary, pipeline-report ("who to call about each deal", its promise's words), policy-answers ("what to do with each answer"), home-paperwork ("each payment, renewal or cancellation"; nothing is paid or moved for you).
- `named: true` only where a setup question names the person: accounts-payable approvers, billing-reconciliation reviewer, deal-desk sender, expense-review reviewer, month-end-close approver, recon signer and commentary reader, rfp-and-pitch approver, risk-and-compliance-review routing, vendor-onboarding approver. accounts-payable's post and pay stay false: its promise says "You post and pay".
- month-end-close: approve and post both sit under the lead (its "one clear list of what to approve"), after the reconciliation and variance sign-offs, so the lane reads in working order; the journal preparer gets no box of its own, so post never appears before approve.
- risk-and-compliance-review: one decide under the second reader (the last check before a hold reaches anyone), named, since routing says who sees each hold.

## Weakest premise
That one decide step on the no-sign-off teams reads as true rather than invented. Each is the act the team's own words leave to the person ("you decide what to do", "who to call stays your choice"), but family-budget and policy-answers are the thinnest; dropping their lists would fall back to the page's text reading, which shows nothing for them.

## Checks
node build.js --check; node --test test/ (171, two new kosmos#11093 tests with controls).
