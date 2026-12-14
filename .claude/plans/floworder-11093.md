# floworder-11093: each workflow team's working order (kosmos#11093)

## What finished looks like

- Every workflow team (37) carries `flowOrder`: each member slot exactly once, in the order the work runs. PigeonPete's
  marketplace swim lane (engine/teamseed.js flowOrderOf, branch appstore-11093) draws the lane in that order.
- build.js takes `flowOrder` as a team field, refuses a list that leaves out, repeats or invents a slot, and refuses it on
  a team with no workflow (Kosmos would drop such a list silently). The built catalogue carries it on workflowTeams only.
- Tests: every workflow team has a valid order, Accounts Payable's is Splinter's, and each refusal with a control.

## Decided

- Shape agreed with PigeonPete (m15099): an array of member slots, beside members.
- Rule for the lead: first when its first focus line routes or starts the work, last when it is the closing summary.
- Judgement calls (named on the PR for Josh to change): deal-desk, month-end-close, payroll-prep, rfp-and-pitch,
  year-end-close, content-calendar, hiring-pipeline, ad-campaign-ops, cash-and-collections.

## Weakest premise

That the first focus line says what each agent does first. Where an agent both starts and closes the work (deal-desk's
lead, month-end-close's lead), the order is a call, not a fact.
