# cashnum-10411: four finance teams repeat no full card, bank account or tax ID number

Card: kosmos#10411 (batch 2), found by the real-file reruns Splinter asked for at 2026-12-07 22:31 CST.

## Why
Cash and Collections, rerun on a scanned bank statement, copied the business's own account number into its summary. It broke no rule: it and three other batch-2 finance teams (Billing Reconciliation, Expense Review, Year-End Close) have no line against repeating numbers, unlike every later team.

## Change
One focus line on every member of the four teams: "Repeats no full card, bank account or tax ID number from the files; the last four digits are enough to say which one." Inserted as text so nothing else in the files moves.

## Checks
- node --test test/: 165 of 165; tools/old-board.js: 0.7.16, 0.8.51, 0.8.52 list 77.
- Every line within 200 characters (focus-guard).
- Cash and Collections rerun on the same scanned statement with the line: the account number appears in nothing it wrote, and every other key item still holds.

## Decided, reversible
- A separate line, not folded into an existing one: the same line on every member is easier to check and to change.
- Declined: an exemption for the business's own receiving account in reminders (they already write "unknown" where payment details go, and the person fills them in); a tax ID clarification for Year-End's contractor member ("missing" or "on file" repeats no number, as the rerun showed).
