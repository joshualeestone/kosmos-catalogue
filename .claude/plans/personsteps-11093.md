# personsteps-11093: where the person signs off, for every workflow team (kosmos#11093)

## Why
Josh wants each team's map to show what every agent does AND where he signs. PigeonPete found 32 of the 37 workflow teams carry their human step only in the blurb, so their swim lanes had no You lane. Splinter (12-14 11:34) gave this to Mona Lisa: person steps in the catalogue, one PR, field agreed with PigeonPete first, judgement calls named.

## The field (agreed with PigeonPete, m15127 and m15128)
`personSteps`, beside `flowOrder` in each workflow team file: a list of `{ from, does, what, named }`.
- `from`: the member slot whose work waits for the person; the gold box sits under that agent's step.
- `does`: approve, post, send, sign, decide, pay, file, publish or book. PigeonPete proposed the first five; pay, file, publish and book were added because the blurbs use them (accounts-payable, sales-tax-prep, content-calendar, trip-planner).
- `what`: 1 to 60 characters, said to the reader; the box's small line.
- `named`: true when a setup question lets the person hand it to someone they name; the You lane then says "or whoever you name".
build.js refuses what the engine would drop (an unknown slot or verb, a bad `what`, a non-boolean `named`, an extra key), and also a repeat, an empty list, entries out of flowOrder's order, a list on a team with no flowOrder, and the field on a team with no workflow, as it does for flowOrder. 36 of the 37 workflow teams carry it, not only the 32, because the page uses it as the only gold-box source wherever present; policy-answers has none (see below).

## How each step was chosen
From the team's own blurb ("you approve, post and pay"), promise and setup questions; `from` is the agent whose output the person acts on; entries follow flowOrder.

## Judgement calls
- Words the verb list lacks: "launch" (ad-campaign-ops) is written as approve with the act in `what` ("each launch sheet, then launch it yourself"); "resolve every flag and run it" (payroll-prep) as decide ("each flag, then run payroll yourself"); "apply the cash" (cash-and-collections) as post ("each confirmed match, applying the cash in your books"); "assign and close" (bug-triage) as decide, and its drafted questions as send; "order and set up" (new-hire-onboarding) as approve ("each kit order and account, then set them up yourself"); "hand out" (lead-router) as send.
- cash-and-collections: the lead brings every match to the person, so approve (each match), post (the cash), send (each reminder) and decide (customers overdue twice or paid short) all sit under the lead, in that order. new-hire-onboarding: send (welcome note and plan; answers to the starter) only. Ordering kit and setting up accounts is work the person does, not a sign-off on the team's work, and none of the nine verbs says it truly, so it has no box. sales-lead-generation keeps only approve and send on each email: its run has no stop to approve contacts. rfp-and-pitch: the person decides each gap and each disagreeing past answer before approving the draft.
- A "needs you" pile is a decide step wherever a team keeps one (inbox-zero, support-inbox, social-replies), and a bank-detail change is a decide step wherever a team names the phone check (accounts-payable, vendor-onboarding). nda-desk decides each ask outside the standard before signing.
- Teams whose blurb names no sign-off get the one act their own lines leave to the person, rather than none, because an empty You lane would read as "this team never waits for you": family-budget sends "each note asking about a charge that appears twice" (the lead's focus); budget-vs-actual, on-call-summary, pipeline-report ("who to call about each deal", its promise's words) and home-paperwork ("each payment, renewal or cancellation"; nothing is paid or moved for you) decide.
- `named: true` only where a setup question names the person: accounts-payable approvers, billing-reconciliation reviewer, deal-desk sender, expense-review reviewer, month-end-close approver, recon signer and commentary reader, rfp-and-pitch approver, vendor-onboarding approver. risk-and-compliance-review stays false: its routing names who sees each hold, not who decides, and its promise says "you make every call". accounts-payable's post and pay stay false: its promise says "You post and pay".
- month-end-close: approve and post both sit under the lead (its "one clear list of what to approve"), after the reconciliation and variance sign-offs, so the lane reads in working order; the journal preparer gets no box of its own, so post never appears before approve.
- risk-and-compliance-review: one decide under the second reader, the last check before a hold reaches anyone.

## Weakest premise
That a decide step on a team with no sign-off in its blurb reads as true rather than invented. Each is the act the team's own words leave to the person ("you decide what to do", "who to call stays your choice"). policy-answers, where no such act exists (it answers the person's own questions), carries no personSteps: its You lane is empty, and the test names it as the one exception.

## Checks
node build.js --check; node --test test/ (171, two new kosmos#11093 tests with controls).
