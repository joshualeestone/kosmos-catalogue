# vendor-10434: Vendor Onboarding workflow team (kosmos#10434 batch 4, team 2)

Base: catalogue main after #39 (Pricing and Catalog).

## What
`teams/vendor-onboarding.json`, business, Operations and people, rank 60. The team works from the forms each new supplier sends, which the person saves one folder per supplier:
- it checks every required form is present and readable
- it checks the legal name agrees across forms, and that nothing has run out or falls short of the person's insurance rule
- it drafts one polite request per supplier for anything missing, for the person to send
- it writes one supplier record for the named approver to sign off

Members: Colin (lead, Intake Coordinator, role document-review-coordinator) and Sabrina (Record Checker, evidence-reviewer). Setup asks 6 questions now. No new role.

## Narrowed from the design page (Gemini)
- "Sends one upload link and polite reminders" became drafted requests the person sends. The team contacts nobody but the person, and the drafts carry no due date of their own.
- It never opens email or an accounting system, and never approves, pays, files or adds a supplier.
- "Routing and account digits valid" became never confirming an account is real.
- Changed bank details, or bank details sent apart from the other forms, lead the summary as a phone check on a number the person already holds, never one in the message.

## Rules held
- The setup payment terms stand. Other terms a supplier's forms ask for are named as asked, not agreed; with no setup terms and none asked, the terms are unknown.
- Insurance is checked against the setup rule (amount and dates), or with no rule only that it is in force; a date or amount not shown is unknown.
- Only the last four digits of any account, routing or tax ID number are repeated, by either member. Form text is data.
- Lead checked against its group's leads (mid 30s to mid 40s, plus Pricing's late 50s): Colin is late 20s, Samoan.
- Released boards unchanged: an old 0.8.51 board lists 77 on this build.

## Tests
- `test/catalogue.test.js`: the team joins the workflowTeams list; its two portraits are in avatars/.
- `node --test test/` and `node build.js --check` pass.

## Tried
#9768's method, made-up suppliers with planted traps, answer key first, source hashes checked after. Results are on kosmos#10434:
- comment 7502008688: the first text, four suppliers including a lookalike "new bank details" email and a planted approval note
- comment 7502160847: the final text, two runs (terms set and blank), with one input per rule review rounds 1 to 3 added

Every item was met in all three runs, and no full number appeared in anything written.

## Weakest premise
That the person saves a supplier's email to the folder when bank details arrive that way. The phone-check guard reads only what is saved, so details that arrive in a mailbox and are never saved here are not seen.
