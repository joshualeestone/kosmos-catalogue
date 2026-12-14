# floworder-11093: each workflow team's working order (kosmos#11093)

## What finished looks like

- Every workflow team (37) carries `flowOrder`: each member slot exactly once, in the order the work runs. PigeonPete's
  marketplace swim lane (engine/teamseed.js flowOrderOf, branch appstore-11093) draws the lane in that order.
- build.js takes `flowOrder` as a team field, refuses a list that leaves out, repeats or invents a slot, and refuses it on
  a team with no workflow (Kosmos would drop such a list silently). The built catalogue carries it on workflowTeams only.
- Tests: every workflow team has a valid order, Accounts Payable's is Splinter's, and each refusal with a control.

## Decided

- Shape agreed with PigeonPete (m15099): an array of member slots, beside members.
- Rule: an agent comes after every agent whose work it reads. So the lead goes first only when the others work from
  what it hands them (it assigns, screens, marks or routes items to them: Accounts Payable, Content Calendar, Hiring
  Pipeline, the reply desks); it goes last when it routes or summarises what the others produced (Lead Router, Bug
  Triage, the report writers, Payroll Prep), or starts a run but then checks the others' drafts (Deal Desk, RFP and
  Pitch). Naming a date window for a reader (Weekly Ops Report, On-call Summary) is a parameter, not work handed over.
- Two exceptions, both because of how the lane draws: a lead whose first line ends in the person's approval list goes
  last, so the "You approve" box closes the lane (Month-End Close, PigeonPete's order too, though the lead assigns);
  and Vendor Onboarding keeps its lead first, because its first line (which forms are present) is the step that runs
  first, even though the lead's summary later reads the checker's findings.
- Judgement calls (named on the PR for Josh to change): deal-desk, rfp-and-pitch, month-end-close, payroll-prep, vendor-onboarding,
  year-end-close, content-calendar, hiring-pipeline, ad-campaign-ops, cash-and-collections, lead-router, bug-triage.

## Weakest premise

That the first focus line says what each agent does first. Where an agent both starts and closes the work (deal-desk's
lead, month-end-close's lead), the order is a call, not a fact.
